import { Injectable, Logger } from '@nestjs/common';
import { Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DRIZZLE } from '../../database/database.module';
import { eq, and } from 'drizzle-orm';
import { fcmTokens } from '../../database/schema';
import type { LibSQLDatabase } from 'drizzle-orm/libsql';
import axios from 'axios';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @Inject(DRIZZLE) private readonly db: LibSQLDatabase,
    private readonly config: ConfigService,
  ) {}

  async sendPushNotification(
    userId: string,
    title: string,
    body: string,
    data?: Record<string, string>,
  ) {
    const tokens = await this.db
      .select()
      .from(fcmTokens)
      .where(eq(fcmTokens.userId, userId));

    if (tokens.length === 0) return;

    const serverKey = this.config.get<string>('fcm.serverKey');
    if (!serverKey) {
      this.logger.warn('FCM server key not configured');
      return;
    }

    for (const tokenRecord of tokens) {
      try {
        await axios.post(
          'https://fcm.googleapis.com/fcm/send',
          {
            to: tokenRecord.token,
            notification: { title, body },
            data,
          },
          {
            headers: {
              Authorization: `key=${serverKey}`,
              'Content-Type': 'application/json',
            },
          },
        );
      } catch (error) {
        // Log error but don't throw — other tokens should still work
        this.logger.error(
          `Failed to send FCM notification to token ${tokenRecord.token}: ${
            error instanceof Error ? error.message : error
          }`,
        );
      }
    }
  }

  async registerFcmToken(
    userId: string,
    dto: { token: string; platform: 'ios' | 'android' },
  ) {
    // Upsert: delete existing then insert (avoid unique constraint conflict)
    await this.db
      .delete(fcmTokens)
      .where(eq(fcmTokens.token, dto.token));

    const [fcmToken] = await this.db
      .insert(fcmTokens)
      .values({
        userId,
        token: dto.token,
        platform: dto.platform,
      })
      .returning();

    return fcmToken;
  }

  async removeFcmToken(userId: string, token: string) {
    await this.db
      .delete(fcmTokens)
      .where(
        and(
          eq(fcmTokens.userId, userId),
          eq(fcmTokens.token, token),
        ),
      );

    return { message: 'FCM token removed' };
  }

  async sendPriceAlertNotification(
    userId: string,
    symbol: string,
    currentPrice: number,
    targetPrice: number | null,
    alertType: string,
  ) {
    let title: string;
    let body: string;

    switch (alertType) {
      case 'above':
        title = `📈 Price Alert: ${symbol}`;
        body = `${symbol} has crossed above Rs. ${targetPrice}. Current price: Rs. ${currentPrice}`;
        break;
      case 'below':
        title = `📉 Price Alert: ${symbol}`;
        body = `${symbol} has dropped below Rs. ${targetPrice}. Current price: Rs. ${currentPrice}`;
        break;
      case 'percent_change':
        title = `📊 Price Alert: ${symbol}`;
        body = `${symbol} has had a significant price change. Current price: Rs. ${currentPrice}`;
        break;
      default:
        title = `🔔 Price Alert: ${symbol}`;
        body = `${symbol} alert triggered. Current price: Rs. ${currentPrice}`;
    }

    await this.sendPushNotification(userId, title, body, {
      type: 'price_alert',
      symbol,
      currentPrice: currentPrice.toString(),
      alertType,
      ...(targetPrice !== null && { targetPrice: targetPrice.toString() }),
    });
  }
}