import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { Inject } from '@nestjs/common';
import { DRIZZLE, REDIS } from '../../database/database.module';
import { eq, and, desc, sql } from 'drizzle-orm';
import { watchlist } from '../../database/schema';
import type { LibSQLDatabase } from 'drizzle-orm/libsql';
import type { Redis } from '@upstash/redis';
import {
  AddToWatchlistDto,
  UpdateWatchlistDto,
} from './watchlist.dto';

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
export class WatchlistService {
  constructor(
    @Inject(DRIZZLE) private readonly db: LibSQLDatabase,
    @Inject(REDIS) private readonly redis: Redis,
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

  async addToWatchlist(userId: string, dto: AddToWatchlistDto) {
    const symbol = dto.symbol.toUpperCase();

    // Check if already in watchlist
    const [existing] = await this.db
      .select()
      .from(watchlist)
      .where(
        and(
          eq(watchlist.userId, userId),
          eq(watchlist.symbol, symbol),
        ),
      );

    if (existing) {
      throw new ConflictException(
        `${symbol} is already in your watchlist`,
      );
    }

    const [item] = await this.db
      .insert(watchlist)
      .values({
        userId,
        symbol,
        groupName: dto.groupName ?? 'Default',
        notes: dto.notes ?? null,
      })
      .returning();

    const priceData = await this.getLivePrice(symbol);

    return {
      ...item,
      currentPrice: priceData?.close ?? priceData?.ltp ?? null,
      change: priceData?.change ?? null,
      changePercent: priceData?.changePercent ?? null,
    };
  }

  async getWatchlist(userId: string) {
    const items = await this.db
      .select()
      .from(watchlist)
      .where(eq(watchlist.userId, userId))
      .orderBy(desc(watchlist.addedAt));

    return Promise.all(
      items.map(async (item) => {
        const priceData = await this.getLivePrice(item.symbol);
        return {
          ...item,
          currentPrice: priceData?.close ?? priceData?.ltp ?? null,
          open: priceData?.open ?? null,
          high: priceData?.high ?? null,
          low: priceData?.low ?? null,
          volume: priceData?.volume ?? null,
          change: priceData?.change ?? null,
          changePercent: priceData?.changePercent ?? null,
        };
      }),
    );
  }

  async getWatchlistGroups(userId: string) {
    const result = await this.db
      .selectDistinct({ groupName: watchlist.groupName })
      .from(watchlist)
      .where(eq(watchlist.userId, userId));

    return result.map((r) => r.groupName).filter(Boolean);
  }

  async removeFromWatchlist(userId: string, watchlistId: string) {
    const [existing] = await this.db
      .select()
      .from(watchlist)
      .where(
        and(
          eq(watchlist.id, watchlistId),
          eq(watchlist.userId, userId),
        ),
      );

    if (!existing) {
      throw new NotFoundException('Watchlist item not found');
    }

    await this.db
      .delete(watchlist)
      .where(eq(watchlist.id, watchlistId));

    return { message: 'Removed from watchlist' };
  }

  async updateWatchlistItem(
    userId: string,
    watchlistId: string,
    dto: UpdateWatchlistDto,
  ) {
    const [existing] = await this.db
      .select()
      .from(watchlist)
      .where(
        and(
          eq(watchlist.id, watchlistId),
          eq(watchlist.userId, userId),
        ),
      );

    if (!existing) {
      throw new NotFoundException('Watchlist item not found');
    }

    const [updated] = await this.db
      .update(watchlist)
      .set({
        ...(dto.groupName !== undefined && { groupName: dto.groupName }),
        ...(dto.notes !== undefined && { notes: dto.notes }),
      })
      .where(eq(watchlist.id, watchlistId))
      .returning();

    const priceData = await this.getLivePrice(updated.symbol);

    return {
      ...updated,
      currentPrice: priceData?.close ?? priceData?.ltp ?? null,
      change: priceData?.change ?? null,
      changePercent: priceData?.changePercent ?? null,
    };
  }
}