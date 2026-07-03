import { Injectable, NotFoundException } from '@nestjs/common';
import { Inject } from '@nestjs/common';
import { DRIZZLE, REDIS } from '../../database/database.module';
import { eq, and } from 'drizzle-orm';
import { portfolios, holdings } from '../../database/schema';
import type { LibSQLDatabase } from 'drizzle-orm/libsql';
import type { Redis } from '@upstash/redis';
import { Parser } from 'json2csv';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const PDFDocument = require('pdfkit');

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

interface HoldingRow {
  symbol: string;
  companyName: string | null;
  sector: string | null;
  quantity: number;
  buyPrice: number;
  currentPrice: number;
  totalInvested: number;
  currentValue: number;
  pnl: number;
  pnlPercent: number;
}

@Injectable()
export class ExportService {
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

  private async getHoldingsData(
    userId: string,
    portfolioId: string,
  ): Promise<HoldingRow[]> {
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

    return Promise.all(
      portfolioHoldings.map(async (h) => {
        const livePrice = await this.getLivePrice(h.symbol);
        const currentPrice = livePrice ?? h.buyPrice;
        const currentValue = currentPrice * h.quantity;
        const pnl = currentValue - h.totalInvested;
        const pnlPercent =
          h.totalInvested > 0
            ? Math.round((pnl / h.totalInvested) * 10000) / 100
            : 0;

        return {
          symbol: h.symbol,
          companyName: h.companyName ?? '',
          sector: h.sector ?? '',
          quantity: h.quantity,
          buyPrice: h.buyPrice,
          currentPrice,
          totalInvested: h.totalInvested,
          currentValue: Math.round(currentValue * 100) / 100,
          pnl: Math.round(pnl * 100) / 100,
          pnlPercent,
        };
      }),
    );
  }

  async exportPortfolioCSV(userId: string, portfolioId: string) {
    const data = await this.getHoldingsData(userId, portfolioId);

    const fields = [
      'symbol',
      'companyName',
      'sector',
      'quantity',
      'buyPrice',
      'currentPrice',
      'totalInvested',
      'currentValue',
      'pnl',
      'pnlPercent',
    ];

    const json2csvParser = new Parser({ fields });
    const csv = json2csvParser.parse(data);

    return csv;
  }

  async exportPortfolioPDF(userId: string, portfolioId: string) {
    const [portfolio] = await this.db
      .select()
      .from(portfolios)
      .where(
        and(eq(portfolios.id, portfolioId), eq(portfolios.userId, userId)),
      );

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    const data = await this.getHoldingsData(userId, portfolioId);

    const totalInvested = data.reduce((s, h) => s + h.totalInvested, 0);
    const totalValue = data.reduce((s, h) => s + h.currentValue, 0);
    const totalPnl = totalValue - totalInvested;
    const totalPnlPercent =
      totalInvested > 0
        ? Math.round((totalPnl / totalInvested) * 10000) / 100
        : 0;

    return new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = [];
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Title
      doc.fontSize(20).text('Neptrack Portfolio Report', { align: 'center' });
      doc.moveDown(0.5);

      // Portfolio info
      doc.fontSize(14).text(`Portfolio: ${portfolio.name}`);
      if (portfolio.description) {
        doc.fontSize(11).text(`Description: ${portfolio.description}`);
      }
      doc
        .fontSize(11)
        .text(`Date: ${new Date().toLocaleDateString('en-US')}`);
      doc.moveDown(0.5);

      // Summary
      doc.fontSize(13).text('Summary', { underline: true });
      doc.fontSize(10);
      doc.text(`Total Invested: Rs. ${totalInvested.toFixed(2)}`);
      doc.text(`Current Value: Rs. ${totalValue.toFixed(2)}`);
      doc.text(
        `Total P&L: Rs. ${totalPnl.toFixed(2)} (${totalPnlPercent > 0 ? '+' : ''}${totalPnlPercent}%)`,
      );
      doc.text(`Holdings: ${data.length}`);
      doc.moveDown(1);

      // Table header
      const tableTop = doc.y;
      const colWidths = [60, 80, 50, 50, 60, 70, 70];
      const headers = [
        'Symbol',
        'Company',
        'Qty',
        'Buy Rs.',
        'Current Rs.',
        'P&L Rs.',
        'P&L %',
      ];

      const startX = 50;
      let y = tableTop;

      // Draw header row
      doc.fontSize(8).font('Helvetica-Bold');
      let x = startX;
      for (let i = 0; i < headers.length; i++) {
        doc.text(headers[i], x, y, { width: colWidths[i], align: 'left' });
        x += colWidths[i];
      }
      y += 15;

      // Draw data rows
      doc.font('Helvetica').fontSize(8);
      for (const row of data) {
        if (y > 750) {
          doc.addPage();
          y = 50;
        }

        x = startX;
        const vals = [
          row.symbol,
          (row.companyName ?? '').substring(0, 15),
          row.quantity.toString(),
          row.buyPrice.toFixed(2),
          row.currentPrice.toFixed(2),
          row.pnl.toFixed(2),
          `${row.pnlPercent > 0 ? '+' : ''}${row.pnlPercent}%`,
        ];

        for (let i = 0; i < vals.length; i++) {
          doc.text(vals[i], x, y, { width: colWidths[i], align: 'left' });
          x += colWidths[i];
        }
        y += 14;
      }

      doc.end();
    });
  }
}