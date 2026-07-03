import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { DRIZZLE, REDIS } from '../../database/database.module';
import { eq, and, desc, isNull } from 'drizzle-orm';
import { alerts } from '../../database/schema';
import type { LibSQLDatabase } from 'drizzle-orm/libsql';
import type { Redis } from '@upstash/redis';
import { CreateAlertDto, UpdateAlertDto } from './alerts.dto';
import { NotificationsService } from '../notifications/notifications.service';

interface StockPriceData {
  symbol: string;
  close: number;
  ltp?: number;
  change: number;
  changePercent: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  previousClose?: number;
}

@Injectable()
export class AlertsService {
  private readonly logger = new Logger(AlertsService.name);

  constructor(
    @Inject(DRIZZLE) private readonly db: LibSQLDatabase,
    @Inject(REDIS) private readonly redis: Redis,
    @Inject(forwardRef(() => NotificationsService))
    private readonly notificationsService: NotificationsService,
  ) {}

  private async getLivePrice(symbol: string): Promise<StockPriceData | null> {
    try {
      const raw = await this.redis.get(`live_prices:${symbol}`);
      if (!raw) return null;
      const data: StockPriceData =
        typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (data && typeof data === 'object' && 'symbol' in data) return data;
      return null;
    } catch {
      // Redis miss or parse error
    }
    return null;
  }

  async createAlert(userId: string, dto: CreateAlertDto) {
    const symbol = dto.symbol.toUpperCase();

    if (dto.alertType === 'percent_change' && !dto.targetPercent) {
      throw new BadRequestException(
        'targetPercent is required for percent_change alerts',
      );
    }

    if (
      (dto.alertType === 'above' || dto.alertType === 'below') &&
      !dto.targetPrice
    ) {
      throw new BadRequestException(
        'targetPrice is required for above/below alerts',
      );
    }

    const priceData = await this.getLivePrice(symbol);
    const currentPrice = priceData?.close ?? priceData?.ltp ?? null;

    const [alert] = await this.db
      .insert(alerts)
      .values({
        userId,
        symbol,
        alertType: dto.alertType,
        targetPrice: dto.targetPrice ?? null,
        targetPercent: dto.targetPercent ?? null,
        currentPrice,
        isActive: true,
      })
      .returning();

    return {
      ...alert,
      currentPrice,
    };
  }

  async getAlerts(userId: string) {
    const userAlerts = await this.db
      .select()
      .from(alerts)
      .where(and(eq(alerts.userId, userId), eq(alerts.isTriggered, false)))
      .orderBy(desc(alerts.createdAt));

    return Promise.all(
      userAlerts.map(async (alert) => {
        const priceData = await this.getLivePrice(alert.symbol);
        return {
          ...alert,
          currentPrice: priceData?.close ?? priceData?.ltp ?? alert.currentPrice,
        };
      }),
    );
  }

  async getAlertById(userId: string, alertId: string) {
    const [alert] = await this.db
      .select()
      .from(alerts)
      .where(and(eq(alerts.id, alertId), eq(alerts.userId, userId)));

    if (!alert) {
      throw new NotFoundException('Alert not found');
    }

    const priceData = await this.getLivePrice(alert.symbol);

    return {
      ...alert,
      currentPrice: priceData?.close ?? priceData?.ltp ?? alert.currentPrice,
    };
  }

  async updateAlert(userId: string, alertId: string, dto: UpdateAlertDto) {
    const [existing] = await this.db
      .select()
      .from(alerts)
      .where(and(eq(alerts.id, alertId), eq(alerts.userId, userId)));

    if (!existing) {
      throw new NotFoundException('Alert not found');
    }

    const [updated] = await this.db
      .update(alerts)
      .set({
        ...(dto.targetPrice !== undefined && { targetPrice: dto.targetPrice }),
        ...(dto.targetPercent !== undefined && {
          targetPercent: dto.targetPercent,
        }),
        ...(dto.alertType !== undefined && { alertType: dto.alertType }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        updatedAt: new Date(),
      })
      .where(eq(alerts.id, alertId))
      .returning();

    return updated;
  }

  async deleteAlert(userId: string, alertId: string) {
    const [existing] = await this.db
      .select()
      .from(alerts)
      .where(and(eq(alerts.id, alertId), eq(alerts.userId, userId)));

    if (!existing) {
      throw new NotFoundException('Alert not found');
    }

    await this.db.delete(alerts).where(eq(alerts.id, alertId));

    return { message: 'Alert deleted successfully' };
  }

  async getAlertHistory(userId: string) {
    return this.db
      .select()
      .from(alerts)
      .where(
        and(eq(alerts.userId, userId), eq(alerts.isTriggered, true)),
      )
      .orderBy(desc(alerts.triggeredAt));
  }

  /**
   * Called by a scheduled task (cron) every 15 seconds.
   * Checks all active, non-triggered alerts against live prices from Redis.
   * Returns triggered alert IDs so the caller can send notifications.
   */
  async checkAlerts() {
    const activeAlerts = await this.db
      .select()
      .from(alerts)
      .where(and(eq(alerts.isActive, true), eq(alerts.isTriggered, false)));

    const triggered: { alertId: string; userId: string; symbol: string; currentPrice: number; targetPrice: number | null; targetPercent: number | null; alertType: string }[] = [];

    for (const alert of activeAlerts) {
      const priceData = await this.getLivePrice(alert.symbol);
      if (!priceData) continue;

      const currentPrice = priceData.close ?? priceData.ltp;
      let isTriggered = false;

      switch (alert.alertType) {
        case 'above':
          isTriggered =
            alert.targetPrice !== null && currentPrice >= alert.targetPrice;
          break;
        case 'below':
          isTriggered =
            alert.targetPrice !== null && currentPrice <= alert.targetPrice;
          break;
        case 'percent_change':
          if (alert.targetPercent !== null && alert.currentPrice !== null) {
            const changePercent =
              ((currentPrice - alert.currentPrice) / alert.currentPrice) * 100;
            isTriggered = Math.abs(changePercent) >= alert.targetPercent;
          }
          break;
      }

      if (isTriggered) {
        await this.db
          .update(alerts)
          .set({
            isTriggered: true,
            triggeredAt: new Date(),
            currentPrice,
            updatedAt: new Date(),
          })
          .where(eq(alerts.id, alert.id));

        triggered.push({
          alertId: alert.id,
          userId: alert.userId,
          symbol: alert.symbol,
          currentPrice,
          targetPrice: alert.targetPrice,
          targetPercent: alert.targetPercent,
          alertType: alert.alertType,
        });

        this.logger.log(
          `Alert ${alert.id} triggered for ${alert.symbol} at ${currentPrice}`,
        );
      }
    }

    return triggered;
  }

  /**
   * Scheduled task: runs every 15 seconds during NEPSE trading hours
   * (Sun-Thu, 11:00 - 15:00 NST) to check price alerts.
   */
  @Cron('*/15 * * * 0-4', {
    name: 'alert-checker',
    timeZone: 'Asia/Kathmandu',
  })
  async scheduledAlertCheck() {
    try {
      // Only check alerts during NEPSE trading hours (Sun-Thu 11:00-15:00 NST)
      const nepalTime = new Date(
        new Date().toLocaleString('en-US', { timeZone: 'Asia/Kathmandu' }),
      );
      const day = nepalTime.getDay();
      const hour = nepalTime.getHours();
      const minute = nepalTime.getMinutes();
      const currentMinutes = hour * 60 + minute;
      if (day > 4 || currentMinutes < 660 || currentMinutes >= 900) {
        return;
      }

      const triggered = await this.checkAlerts();

      for (const alert of triggered) {
        await this.notificationsService.sendPriceAlertNotification(
          alert.userId,
          alert.symbol,
          alert.currentPrice,
          alert.targetPrice,
          alert.alertType,
        );
      }

      if (triggered.length > 0) {
        this.logger.log(`Alert check: ${triggered.length} alert(s) triggered`);
      }
    } catch (err: any) {
      this.logger.error(`Scheduled alert check failed: ${err.message}`);
    }
  }
}