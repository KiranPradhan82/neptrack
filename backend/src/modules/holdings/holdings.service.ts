import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { Inject } from '@nestjs/common';
import { DRIZZLE, REDIS } from '../../database/database.module';
import { eq, and, desc } from 'drizzle-orm';
import {
  portfolios,
  holdings,
  transactions,
} from '../../database/schema';
import type { LibSQLDatabase } from 'drizzle-orm/libsql';
import type { Redis } from '@upstash/redis';
import {
  AddHoldingDto,
  UpdateHoldingDto,
  AddTransactionDto,
} from './holdings.dto';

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
export class HoldingsService {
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

  private async enrichHolding(holding: any) {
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
  }

  async addHolding(userId: string, portfolioId: string, dto: AddHoldingDto) {
    // Verify portfolio belongs to user
    const [portfolio] = await this.db
      .select()
      .from(portfolios)
      .where(
        and(eq(portfolios.id, portfolioId), eq(portfolios.userId, userId)),
      );

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    const totalInvested = dto.quantity * dto.buyPrice;

    const [holding] = await this.db
      .insert(holdings)
      .values({
        portfolioId,
        symbol: dto.symbol.toUpperCase(),
        companyName: dto.companyName ?? null,
        sector: dto.sector ?? null,
        quantity: dto.quantity,
        buyPrice: dto.buyPrice,
        buyDate: dto.buyDate ?? null,
        totalInvested,
        notes: dto.notes ?? null,
      })
      .returning();

    // Create initial buy transaction
    await this.db.insert(transactions).values({
      holdingId: holding.id,
      type: 'buy',
      quantity: dto.quantity,
      price: dto.buyPrice,
      totalAmount: totalInvested,
      fees: 0,
      date: dto.buyDate ?? new Date().toISOString().split('T')[0],
      notes: 'Initial buy',
    });

    return this.enrichHolding(holding);
  }

  async getHoldings(portfolioId: string) {
    const portfolioHoldings = await this.db
      .select()
      .from(holdings)
      .where(eq(holdings.portfolioId, portfolioId))
      .orderBy(desc(holdings.updatedAt));

    return Promise.all(
      portfolioHoldings.map((h) => this.enrichHolding(h)),
    );
  }

  async getHoldingById(userId: string, holdingId: string) {
    const [holding] = await this.db
      .select()
      .from(holdings)
      .innerJoin(portfolios, eq(holdings.portfolioId, portfolios.id))
      .where(
        and(
          eq(holdings.id, holdingId),
          eq(portfolios.userId, userId),
        ),
      );

    if (!holding) {
      throw new NotFoundException('Holding not found');
    }

    return this.enrichHolding(holding.holdings);
  }

  async updateHolding(
    userId: string,
    holdingId: string,
    dto: UpdateHoldingDto,
  ) {
    const [holdingRow] = await this.db
      .select()
      .from(holdings)
      .innerJoin(portfolios, eq(holdings.portfolioId, portfolios.id))
      .where(
        and(
          eq(holdings.id, holdingId),
          eq(portfolios.userId, userId),
        ),
      );

    if (!holdingRow) {
      throw new NotFoundException('Holding not found');
    }

    const holding = holdingRow.holdings;

    const newQuantity = dto.quantity ?? holding.quantity;
    const newBuyPrice = dto.buyPrice ?? holding.buyPrice;
    const newTotalInvested = newQuantity * newBuyPrice;

    // If price or quantity changed, create a new transaction
    if (
      (dto.quantity !== undefined && dto.quantity !== holding.quantity) ||
      (dto.buyPrice !== undefined && dto.buyPrice !== holding.buyPrice)
    ) {
      await this.db.insert(transactions).values({
        holdingId: holding.id,
        type: 'buy',
        quantity: newQuantity,
        price: newBuyPrice,
        totalAmount: newTotalInvested,
        fees: 0,
        date: new Date().toISOString().split('T')[0],
        notes: 'Holding updated — price/quantity adjustment',
      });
    }

    const [updated] = await this.db
      .update(holdings)
      .set({
        ...(dto.quantity !== undefined && { quantity: newQuantity }),
        ...(dto.buyPrice !== undefined && { buyPrice: newBuyPrice }),
        ...(dto.notes !== undefined && { notes: dto.notes }),
        totalInvested: newTotalInvested,
        updatedAt: new Date(),
      })
      .where(eq(holdings.id, holdingId))
      .returning();

    return this.enrichHolding(updated);
  }

  async deleteHolding(userId: string, holdingId: string) {
    const [holdingRow] = await this.db
      .select()
      .from(holdings)
      .innerJoin(portfolios, eq(holdings.portfolioId, portfolios.id))
      .where(
        and(
          eq(holdings.id, holdingId),
          eq(portfolios.userId, userId),
        ),
      );

    if (!holdingRow) {
      throw new NotFoundException('Holding not found');
    }

    // Cascade delete will handle transactions
    await this.db.delete(holdings).where(eq(holdings.id, holdingId));

    return { message: 'Holding deleted successfully' };
  }

  async addTransaction(
    userId: string,
    holdingId: string,
    dto: AddTransactionDto,
  ) {
    const [holdingRow] = await this.db
      .select()
      .from(holdings)
      .innerJoin(portfolios, eq(holdings.portfolioId, portfolios.id))
      .where(
        and(
          eq(holdings.id, holdingId),
          eq(portfolios.userId, userId),
        ),
      );

    if (!holdingRow) {
      throw new NotFoundException('Holding not found');
    }

    const holding = holdingRow.holdings;
    const totalAmount = dto.quantity * dto.price + (dto.fees ?? 0);

    if (dto.type === 'sell') {
      if (dto.quantity > holding.quantity) {
        throw new BadRequestException(
          'Cannot sell more shares than held. Current quantity: ' +
            holding.quantity,
        );
      }

      const newQuantity = holding.quantity - dto.quantity;
      const newTotalInvested =
        holding.totalInvested -
        (dto.quantity / holding.quantity) * holding.totalInvested;

      await this.db.insert(transactions).values({
        holdingId,
        type: 'sell',
        quantity: dto.quantity,
        price: dto.price,
        totalAmount,
        fees: dto.fees ?? 0,
        date: dto.date,
        notes: dto.notes ?? null,
      });

      await this.db
        .update(holdings)
        .set({
          quantity: newQuantity,
          totalInvested: Math.max(0, newTotalInvested),
          updatedAt: new Date(),
        })
        .where(eq(holdings.id, holdingId));
    } else if (dto.type === 'buy') {
      const newQuantity = holding.quantity + dto.quantity;
      const newTotalInvested = holding.totalInvested + totalAmount;

      await this.db.insert(transactions).values({
        holdingId,
        type: 'buy',
        quantity: dto.quantity,
        price: dto.price,
        totalAmount,
        fees: dto.fees ?? 0,
        date: dto.date,
        notes: dto.notes ?? null,
      });

      await this.db
        .update(holdings)
        .set({
          quantity: newQuantity,
          totalInvested: newTotalInvested,
          updatedAt: new Date(),
        })
        .where(eq(holdings.id, holdingId));
    } else {
      // dividend — just record it, no holding changes
      await this.db.insert(transactions).values({
        holdingId,
        type: 'dividend',
        quantity: dto.quantity,
        price: dto.price,
        totalAmount,
        fees: dto.fees ?? 0,
        date: dto.date,
        notes: dto.notes ?? null,
      });
    }

    const [updated] = await this.db
      .select()
      .from(holdings)
      .where(eq(holdings.id, holdingId));

    return this.enrichHolding(updated!);
  }

  async getTransactions(holdingId: string) {
    return this.db
      .select()
      .from(transactions)
      .where(eq(transactions.holdingId, holdingId))
      .orderBy(desc(transactions.createdAt));
  }
}