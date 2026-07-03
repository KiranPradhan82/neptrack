import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { Inject } from '@nestjs/common';
import { DRIZZLE, REDIS } from '../../database/database.module';
import { eq, and, desc, sql, sum } from 'drizzle-orm';
import {
  portfolios,
  holdings,
  transactions,
  users,
} from '../../database/schema';
import type { LibSQLDatabase } from 'drizzle-orm/libsql';
import type { Redis } from '@upstash/redis';
import { CreatePortfolioDto, UpdatePortfolioDto } from './portfolio.dto';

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
export class PortfolioService {
  constructor(
    @Inject(DRIZZLE) private readonly db: LibSQLDatabase,
    @Inject(REDIS) private readonly redis: Redis,
  ) {}

  private async getLivePrice(symbol: string): Promise<number | null> {
    try {
      const raw = await this.redis.get(`live_prices:${symbol}`);
      if (raw) {
        const data: StockPriceData =
          typeof raw === 'string' ? JSON.parse(raw) : raw;
        return data.close ?? data.ltp ?? null;
      }
    } catch {
      // Redis miss or parse error
    }
    return null;
  }

  async createPortfolio(userId: string, dto: CreatePortfolioDto) {
    // If this portfolio should be default, unset others first
    if (dto.isDefault) {
      await this.db
        .update(portfolios)
        .set({ isDefault: false, updatedAt: new Date() })
        .where(and(eq(portfolios.userId, userId), eq(portfolios.isDefault, true)));
    }

    const [portfolio] = await this.db
      .insert(portfolios)
      .values({
        userId,
        name: dto.name,
        description: dto.description ?? null,
        color: dto.color ?? null,
        isDefault: dto.isDefault ?? false,
      })
      .returning();

    return portfolio;
  }

  async getPortfolios(userId: string) {
    const userPortfolios = await this.db
      .select()
      .from(portfolios)
      .where(eq(portfolios.userId, userId))
      .orderBy(desc(portfolios.updatedAt));

    const results = await Promise.all(
      userPortfolios.map(async (portfolio) => {
        const portfolioHoldings = await this.db
          .select()
          .from(holdings)
          .where(eq(holdings.portfolioId, portfolio.id));

        let totalInvested = 0;
        let currentValue = 0;

        for (const holding of portfolioHoldings) {
          const livePrice = await this.getLivePrice(holding.symbol);
          const currentPrice = livePrice ?? holding.buyPrice;
          totalInvested += holding.totalInvested;
          currentValue += currentPrice * holding.quantity;
        }

        const pnl = currentValue - totalInvested;
        const pnlPercent =
          totalInvested > 0 ? (pnl / totalInvested) * 100 : 0;

        return {
          ...portfolio,
          totalInvested,
          currentValue,
          pnl,
          pnlPercent: Math.round(pnlPercent * 100) / 100,
          holdingsCount: portfolioHoldings.length,
        };
      }),
    );

    return results;
  }

  async getPortfolioById(userId: string, portfolioId: string) {
    const [portfolio] = await this.db
      .select()
      .from(portfolios)
      .where(
        and(eq(portfolios.id, portfolioId), eq(portfolios.userId, userId)),
      );

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    const portfolioHoldings = await this.db
      .select()
      .from(holdings)
      .where(eq(holdings.portfolioId, portfolioId));

    const holdingsWithLive = await Promise.all(
      portfolioHoldings.map(async (holding) => {
        const livePrice = await this.getLivePrice(holding.symbol);
        const currentPrice = livePrice ?? holding.buyPrice;
        const currentValue = currentPrice * holding.quantity;
        const pnl = currentValue - holding.totalInvested;
        const pnlPercent =
          holding.totalInvested > 0
            ? (pnl / holding.totalInvested) * 100
            : 0;

        return {
          ...holding,
          currentPrice,
          currentValue,
          pnl,
          pnlPercent: Math.round(pnlPercent * 100) / 100,
        };
      }),
    );

    const totalInvested = holdingsWithLive.reduce(
      (sum, h) => sum + h.totalInvested,
      0,
    );
    const currentValue = holdingsWithLive.reduce(
      (sum, h) => sum + h.currentValue,
      0,
    );
    const pnl = currentValue - totalInvested;
    const pnlPercent =
      totalInvested > 0 ? (pnl / totalInvested) * 100 : 0;

    return {
      ...portfolio,
      totalInvested,
      currentValue,
      pnl,
      pnlPercent: Math.round(pnlPercent * 100) / 100,
      holdings: holdingsWithLive,
    };
  }

  async updatePortfolio(
    userId: string,
    portfolioId: string,
    dto: UpdatePortfolioDto,
  ) {
    const [existing] = await this.db
      .select()
      .from(portfolios)
      .where(
        and(eq(portfolios.id, portfolioId), eq(portfolios.userId, userId)),
      );

    if (!existing) {
      throw new NotFoundException('Portfolio not found');
    }

    if (dto.isDefault) {
      await this.db
        .update(portfolios)
        .set({ isDefault: false, updatedAt: new Date() })
        .where(
          and(
            eq(portfolios.userId, userId),
            eq(portfolios.isDefault, true),
            sql`${portfolios.id} != ${portfolioId}`,
          ),
        );
    }

    const [updated] = await this.db
      .update(portfolios)
      .set({
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.color !== undefined && { color: dto.color }),
        ...(dto.isDefault !== undefined && { isDefault: dto.isDefault }),
        updatedAt: new Date(),
      })
      .where(eq(portfolios.id, portfolioId))
      .returning();

    return updated;
  }

  async deletePortfolio(userId: string, portfolioId: string) {
    const [existing] = await this.db
      .select()
      .from(portfolios)
      .where(
        and(eq(portfolios.id, portfolioId), eq(portfolios.userId, userId)),
      );

    if (!existing) {
      throw new NotFoundException('Portfolio not found');
    }

    // Cascade delete will handle holdings and transactions
    await this.db
      .delete(portfolios)
      .where(eq(portfolios.id, portfolioId));

    return { message: 'Portfolio deleted successfully' };
  }

  async getPortfolioAnalytics(userId: string, portfolioId: string) {
    const [portfolio] = await this.db
      .select()
      .from(portfolios)
      .where(
        and(eq(portfolios.id, portfolioId), eq(portfolios.userId, userId)),
      );

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    const portfolioHoldings = await this.db
      .select()
      .from(holdings)
      .where(eq(holdings.portfolioId, portfolioId));

    const holdingsWithLive = await Promise.all(
      portfolioHoldings.map(async (holding) => {
        const livePrice = await this.getLivePrice(holding.symbol);
        const currentPrice = livePrice ?? holding.buyPrice;
        const currentValue = currentPrice * holding.quantity;
        const pnl = currentValue - holding.totalInvested;
        const pnlPercent =
          holding.totalInvested > 0
            ? (pnl / holding.totalInvested) * 100
            : 0;

        return {
          ...holding,
          currentPrice,
          currentValue,
          pnl,
          pnlPercent: Math.round(pnlPercent * 100) / 100,
        };
      }),
    );

    const totalInvested = holdingsWithLive.reduce(
      (sum, h) => sum + h.totalInvested,
      0,
    );
    const currentValue = holdingsWithLive.reduce(
      (sum, h) => sum + h.currentValue,
      0,
    );
    const totalPnl = currentValue - totalInvested;
    const totalPnlPercent =
      totalInvested > 0 ? (totalPnl / totalInvested) * 100 : 0;

    // Sector allocation
    const sectorMap = new Map<string, { invested: number; current: number }>();
    for (const h of holdingsWithLive) {
      const sector = h.sector || 'Unknown';
      const existing = sectorMap.get(sector) || { invested: 0, current: 0 };
      existing.invested += h.totalInvested;
      existing.current += h.currentValue;
      sectorMap.set(sector, existing);
    }

    const sectorAllocation = Array.from(sectorMap.entries()).map(
      ([sector, data]) => ({
        sector,
        invested: data.invested,
        current: data.current,
        weight:
          totalInvested > 0
            ? Math.round((data.invested / totalInvested) * 10000) / 100
            : 0,
      }),
    );

    // Top performers sorted by P&L percentage
    const topPerformers = [...holdingsWithLive]
      .sort((a, b) => b.pnlPercent - a.pnlPercent)
      .slice(0, 5)
      .map((h) => ({
        id: h.id,
        symbol: h.symbol,
        companyName: h.companyName,
        pnl: h.pnl,
        pnlPercent: h.pnlPercent,
      }));

    // Bottom performers
    const bottomPerformers = [...holdingsWithLive]
      .sort((a, b) => a.pnlPercent - b.pnlPercent)
      .slice(0, 5)
      .map((h) => ({
        id: h.id,
        symbol: h.symbol,
        companyName: h.companyName,
        pnl: h.pnl,
        pnlPercent: h.pnlPercent,
      }));

    return {
      portfolioId,
      portfolioName: portfolio.name,
      totalInvested,
      currentValue,
      totalPnl,
      totalPnlPercent: Math.round(totalPnlPercent * 100) / 100,
      holdingsCount: holdingsWithLive.length,
      sectorAllocation,
      topPerformers,
      bottomPerformers,
    };
  }
}