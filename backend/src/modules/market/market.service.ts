import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { DRIZZLE, REDIS } from '../../database/database.module';
import { type LibSQLDatabase } from 'drizzle-orm/libsql';
import { Redis } from '@upstash/redis';
import { stockPrices, marketIndices } from '../../database/schema';
import { eq, desc, gte, and, sql } from 'drizzle-orm';
import axios from 'axios';
import * as cheerio from 'cheerio';

import type {
  StockPriceData,
  MarketIndexData,
  StockDetailData,
  TopGainersLosers,
  SectorPerformance,
  MarketStatus,
  RawScrapedRow,
  ScraperSource,
  ScraperResult,
} from './market.types';

import {
  NEPSE_TIMEZONE,
  MARKET_OPEN_HOUR,
  MARKET_OPEN_MINUTE,
  MARKET_CLOSE_HOUR,
  MARKET_CLOSE_MINUTE,
  MARKET_OPEN_DAYS,
  PRICE_CACHE_TTL,
  INDEX_CACHE_TTL,
  HISTORY_CACHE_TTL,
  STOCK_LIST_CACHE_TTL,
  SECTOR_CACHE_TTL,
  SCRAPE_TIMEOUT_MS,
  RATE_LIMIT_DELAY_MS,
  SCRAPER_USER_AGENT,
  REDIS_KEY_LIVE_PRICE,
  REDIS_KEY_MARKET_INDICES,
  REDIS_KEY_STOCK_LIST,
  REDIS_KEY_HISTORICAL,
  REDIS_KEY_SECTOR,
  TOP_N_GAINERS_LOSERS,
  NEPSE_ALPHA_API_URL,
  NEPSE_ALPHA_LIVE_URL,
  NEPSE_ALPHA_BASE_URL,
  SHARESANSAR_STOCK_PRICE_URL,
  SHARESANSAR_BASE_URL,
  MEROLAGANI_BASE_URL,
  NEPSE_API_TODAY_PRICE,
} from './market.constants';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Parse a numeric string that may contain commas or be wrapped in whitespace */
function parseNum(val: string | number | undefined | null, fallback = 0): number {
  if (val === undefined || val === null) return fallback;
  if (typeof val === 'number') return isNaN(val) ? fallback : val;
  const cleaned = String(val).replace(/,/g, '').trim();
  const n = Number(cleaned);
  return isNaN(n) ? fallback : n;
}

/** Sleep helper for rate-limiting */
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Get today's date string in YYYY-MM-DD (Nepal time) */
function todayNepal(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: NEPSE_TIMEZONE });
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

@Injectable()
export class MarketService {
  private readonly logger = new Logger(MarketService.name);

  constructor(
    @Inject(DRIZZLE) private readonly db: LibSQLDatabase,
    @Inject(REDIS) private readonly redis: Redis,
  ) {}

  // =========================================================================
  // MARKET HOURS
  // =========================================================================

  /** Check whether NEPSE is currently open (Sun–Thu 11:00–15:00 NST) */
  isMarketOpen(): boolean {
    const now = new Date();
    const nepalTime = new Date(
      now.toLocaleString('en-US', { timeZone: NEPSE_TIMEZONE }),
    );
    // JS getDay(): 0=Sun … 6=Sat → NEPSE open Sun(0)–Thu(4)
    const day = nepalTime.getDay();
    const hour = nepalTime.getHours();
    const minute = nepalTime.getMinutes();

    if (!MARKET_OPEN_DAYS.includes(day as any)) return false;

    const currentMinutes = hour * 60 + minute;
    const openMinutes = MARKET_OPEN_HOUR * 60 + MARKET_OPEN_MINUTE;
    const closeMinutes = MARKET_CLOSE_HOUR * 60 + MARKET_CLOSE_MINUTE;

    return currentMinutes >= openMinutes && currentMinutes < closeMinutes;
  }

  /** Richer status object for the /status endpoint */
  getMarketStatus(): MarketStatus {
    const now = new Date();
    const nepalTime = new Date(
      now.toLocaleString('en-US', { timeZone: NEPSE_TIMEZONE }),
    );
    const day = nepalTime.getDay();
    const isOpen = this.isMarketOpen();

    let status: MarketStatus['status'];
    let message: string;

    if (isOpen) {
      status = 'open';
      message = 'Market is currently open';
    } else if (day === 5 || day === 6) {
      status = 'holiday';
      message = day === 6 ? 'Today is Saturday – market closed' : 'Today is Friday – market closed';
    } else {
      status = 'closed';
      message = 'Market is currently closed';
    }

    return { isOpen, status, message };
  }

  // =========================================================================
  // MAIN ORCHESTRATION
  // =========================================================================

  /**
   * Scrape all live prices with fallback chain:
   *   nepsealpha → sharesansar → merolagani → Redis cache
   */
  async scrapeAllLivePrices(): Promise<StockPriceData[]> {
    const today = todayNepal();
    const scrapers: { name: ScraperSource; fn: () => Promise<StockPriceData[]> }[] = [
      { name: 'nepse_alpha', fn: () => this.scrapeNepseAlpha() },
      { name: 'sharesansar', fn: () => this.scrapeSharesansar() },
      { name: 'merolagani', fn: () => this.scrapeMerolagani() },
    ];

    let lastError = '';

    for (const scraper of scrapers) {
      const start = Date.now();
      try {
        const data = await scraper.fn();
        const duration = Date.now() - start;

        if (data && data.length > 0) {
          this.logger.log(
            `✅ ${scraper.name} returned ${data.length} stocks in ${duration}ms`,
          );

          // Persist to Redis
          await this.cacheLivePrices(data);

          // Persist to Turso (fire-and-forget with basic error log)
          this.persistToDatabase(data, today).catch((err) =>
            this.logger.warn(`DB persist failed: ${err.message}`),
          );

          return data;
        }
      } catch (err: any) {
        lastError = err?.message ?? 'unknown';
        const duration = Date.now() - start;
        this.logger.warn(
          `❌ ${scraper.name} failed after ${duration}ms – ${lastError}`,
        );
      }
    }

    // All scrapers failed → return cached data
    this.logger.warn('All scrapers failed – falling back to Redis cache');
    const cached = await this.getCachedLivePrices();
    if (cached.length > 0) return cached;

    // Even cache empty → try Turso as last resort
    this.logger.warn('Redis cache miss – falling back to Turso');
    try {
      const rows = await this.db
        .select()
        .from(stockPrices)
        .where(eq(stockPrices.date, today))
        .limit(500);
      return rows.map(this.rowToStockPriceData('database'));
    } catch {
      return [];
    }
  }

  // =========================================================================
  // SCRAPER: NEPSE ALPHA
  // =========================================================================

  async scrapeNepseAlpha(): Promise<StockPriceData[]> {
    const today = todayNepal();

    // Strategy 1 – Try the JSON API endpoint
    try {
      const { data } = await axios.get(NEPSE_ALPHA_LIVE_URL, {
        timeout: SCRAPE_TIMEOUT_MS,
        headers: {
          'User-Agent': SCRAPER_USER_AGENT,
          Accept: 'application/json',
        },
      });

      if (Array.isArray(data)) {
        return data
          .map((item: any) => this.normaliseRow({ ...item, date: today }, 'nepse_alpha'))
          .filter((p): p is StockPriceData => p !== null);
      }
    } catch {
      this.logger.debug('NEPSE Alpha live API failed, trying stocks API…');
    }

    // Strategy 2 – Try the /api/stocks endpoint
    try {
      const { data } = await axios.get(NEPSE_ALPHA_API_URL, {
        timeout: SCRAPE_TIMEOUT_MS,
        headers: {
          'User-Agent': SCRAPER_USER_AGENT,
          Accept: 'application/json',
        },
      });

      const items = Array.isArray(data) ? data : data?.data ?? data?.stocks;
      if (Array.isArray(items)) {
        return items
          .map((item: any) => this.normaliseRow({ ...item, date: today }, 'nepse_alpha'))
          .filter((p): p is StockPriceData => p !== null);
      }
    } catch {
      this.logger.debug('NEPSE Alpha stocks API failed, trying HTML parse…');
    }

    // Strategy 3 – Scrape the main page HTML
    try {
      const { data: html } = await axios.get(NEPSE_ALPHA_BASE_URL, {
        timeout: SCRAPE_TIMEOUT_MS,
        headers: { 'User-Agent': SCRAPER_USER_AGENT },
      });
      return this.parseNepseAlphaHtml(html, today);
    } catch (err: any) {
      throw new Error(`NEPSE Alpha HTML parse failed: ${err.message}`);
    }
  }

  private parseNepseAlphaHtml(html: string, date: string): StockPriceData[] {
    const $ = cheerio.load(html);
    const results: StockPriceData[] = [];

    // NEPSE Alpha renders a table with stock data
    $('table tbody tr').each((_, el) => {
      const cols = $(el).find('td');
      if (cols.length < 6) return;

      const text = (i: number) => $(cols[i]).text().trim();
      const row: RawScrapedRow = {
        symbol: text(1) || text(0),
        companyName: text(0),
        open: text(2),
        high: text(3),
        low: text(4),
        close: text(5),
        volume: text(cols.length > 6 ? 6 : -1),
        change: text(cols.length > 7 ? 7 : -1),
        changePercent: text(cols.length > 8 ? 8 : -1),
        date,
      };

      const normalised = this.normaliseRow(row, 'nepse_alpha');
      if (normalised) results.push(normalised);
    });

    return results;
  }

  // =========================================================================
  // SCRAPER: SHARE SANSAR
  // =========================================================================

  async scrapeSharesansar(): Promise<StockPriceData[]> {
    const today = todayNepal();

    // Strategy 1 – Try fetching the stock price page (HTML)
    try {
      const { data: html } = await axios.get(SHARESANSAR_STOCK_PRICE_URL, {
        timeout: SCRAPE_TIMEOUT_MS,
        headers: { 'User-Agent': SCRAPER_USER_AGENT },
        // Some pages require a referer
      });
      return this.parseSharesansarHtml(html, today);
    } catch {
      this.logger.debug('ShareSansar HTML parse failed, trying API…');
    }

    // Strategy 2 – Try their AJAX/API endpoint
    try {
      const { data } = await axios.post(
        `${SHARESANSAR_BASE_URL}/stockprice`,
        new URLSearchParams({ _token: '', symbol: '' }).toString(),
        {
          timeout: SCRAPE_TIMEOUT_MS,
          headers: {
            'User-Agent': SCRAPER_USER_AGENT,
            'Content-Type': 'application/x-www-form-urlencoded',
            Referer: SHARESANSAR_STOCK_PRICE_URL,
          },
        },
      );

      if (Array.isArray(data)) {
        return data
          .map((item: any) => this.normaliseRow({ ...item, date: today }, 'sharesansar'))
          .filter((p): p is StockPriceData => p !== null);
      }
    } catch (err: any) {
      throw new Error(`ShareSansar scraping failed: ${err.message}`);
    }

    return [];
  }

  private parseSharesansarHtml(html: string, date: string): StockPriceData[] {
    const $ = cheerio.load(html);
    const results: StockPriceData[] = [];

    // ShareSansar uses a table with specific column layout
    // Typically: SN, Symbol, Company, LTP, Change, % Change, Open, High, Low, Volume
    $('table tbody tr').each((_, el) => {
      const cols = $(el).find('td');
      if (cols.length < 8) return;

      const text = (i: number) => $(cols[i]).text().trim();
      const row: RawScrapedRow = {
        symbol: text(1),
        companyName: text(2),
        open: text(6),
        high: text(7),
        low: text(8),
        close: text(3), // LTP
        volume: text(cols.length > 9 ? 9 : -1),
        change: text(4),
        changePercent: text(5),
        date,
      };

      const normalised = this.normaliseRow(row, 'sharesansar');
      if (normalised) results.push(normalised);
    });

    // Also try alternate table structure with thead
    if (results.length === 0) {
      $('table tr').each((_, el) => {
        const cols = $(el).find('td');
        if (cols.length < 5) return;

        // Attempt to detect symbol column (all-caps short code)
        let symbol = '';
        for (let i = 0; i < Math.min(cols.length, 4); i++) {
          const t = $(cols[i]).text().trim();
          if (/^[A-Z]{3,6}$/.test(t)) {
            symbol = t;
            break;
          }
        }
        if (!symbol) return;

        const row: RawScrapedRow = { symbol, date };
        $(cols).each((i, col) => {
          const t = $(col).text().trim().toLowerCase();
          if (t.includes('open')) row.open = t;
          else if (t.includes('high')) row.high = t;
          else if (t.includes('low')) row.low = t;
          else if (t.includes('ltp') || t.includes('close')) row.close = t;
          else if (t.includes('vol')) row.volume = t;
          else if (t.includes('change') && !t.includes('%')) row.change = t;
          else if (t.includes('%') || t.includes('chg')) row.changePercent = t;
        });

        const normalised = this.normaliseRow(row, 'sharesansar');
        if (normalised) results.push(normalised);
      });
    }

    return results;
  }

  // =========================================================================
  // SCRAPER: MERO LAGANI
  // =========================================================================

  async scrapeMerolagani(): Promise<StockPriceData[]> {
    const today = todayNepal();

    // Strategy 1 – Scrape the stock listing HTML page
    try {
      const { data: html } = await axios.get(MEROLAGANI_BASE_URL, {
        timeout: SCRAPE_TIMEOUT_MS,
        headers: {
          'User-Agent': SCRAPER_USER_AGENT,
          Accept: 'text/html',
        },
      });
      const parsed = this.parseMerolaganiHtml(html, today);
      if (parsed.length > 0) return parsed;
    } catch {
      this.logger.debug('Merolagani main page failed, trying stockdetail…');
    }

    // Strategy 2 – Try their stock detail/search API
    try {
      const { data: html } = await axios.get(`${MEROLAGANI_BASE_URL}/stockdetail`, {
        timeout: SCRAPE_TIMEOUT_MS,
        headers: { 'User-Agent': SCRAPER_USER_AGENT },
      });
      return this.parseMerolaganiHtml(html, today);
    } catch (err: any) {
      throw new Error(`Merolagani scraping failed: ${err.message}`);
    }
  }

  private parseMerolaganiHtml(html: string, date: string): StockPriceData[] {
    const $ = cheerio.load(html);
    const results: StockPriceData[] = [];

    // Merolagani uses a table layout for live trading data
    $('table tbody tr').each((_, el) => {
      const cols = $(el).find('td');
      if (cols.length < 6) return;

      const text = (i: number) => $(cols[i]).text().trim();

      // Merolagani table columns: Symbol, LTP, Change, %Change, Open, High, Low, Volume, ...
      const row: RawScrapedRow = {
        symbol: text(0),
        close: text(1),   // LTP column
        change: text(2),
        changePercent: text(3),
        open: text(4),
        high: text(5),
        low: text(6),
        volume: text(cols.length > 7 ? 7 : -1),
        date,
      };

      const normalised = this.normaliseRow(row, 'merolagani');
      if (normalised) results.push(normalised);
    });

    return results;
  }

  // =========================================================================
  // SCRAPER: MARKET INDICES
  // =========================================================================

  async scrapeMarketIndices(): Promise<MarketIndexData[]> {
    // Try to get indices from any available source
    const sources: (() => Promise<MarketIndexData[]>)[] = [
      () => this.scrapeIndicesNepseAlpha(),
      () => this.scrapeIndicesSharesansar(),
      () => this.scrapeIndicesMerolagani(),
    ];

    for (const fn of sources) {
      try {
        const indices = await fn();
        if (indices && indices.length > 0) {
          await this.cacheMarketIndices(indices);
          return indices;
        }
      } catch (err: any) {
        this.logger.debug(`Index source failed: ${err.message}`);
      }
    }

    // Fallback to cache
    const cached = await this.redis.get<MarketIndexData[]>(REDIS_KEY_MARKET_INDICES);
    return cached ?? [];
  }

  private async scrapeIndicesNepseAlpha(): Promise<MarketIndexData[]> {
    const { data } = await axios.get(`${NEPSE_ALPHA_BASE_URL}/api/index`, {
      timeout: SCRAPE_TIMEOUT_MS,
      headers: { 'User-Agent': SCRAPER_USER_AGENT, Accept: 'application/json' },
    });

    const items = Array.isArray(data) ? data : data?.data ?? data?.indices;
    if (!Array.isArray(items)) return [];

    return items.map((item: any) => ({
      name: item.name ?? item.indexName ?? 'NEPSE',
      value: parseNum(item.value ?? item.indexValue),
      change: parseNum(item.change ?? item.pointChange),
      changePercent: parseNum(item.changePercent ?? item.percentChange),
    }));
  }

  private async scrapeIndicesSharesansar(): Promise<MarketIndexData[]> {
    const { data: html } = await axios.get(SHARESANSAR_BASE_URL, {
      timeout: SCRAPE_TIMEOUT_MS,
      headers: { 'User-Agent': SCRAPER_USER_AGENT },
    });

    const $ = cheerio.load(html);
    const indices: MarketIndexData[] = [];

    // Look for elements containing NEPSE index value
    const indexSelectors = [
      '.index-value',
      '#nepse-index',
      '.market-index',
      '.ticker-value',
    ];

    for (const sel of indexSelectors) {
      $(sel).each((_, el) => {
        const name = $(el).closest('.index-card, .index-item, .ticker-item')
          .find('.index-name, .name, .title')
          .text()
          .trim() || 'NEPSE';

        const valueText = $(el).text().trim();
        const value = parseNum(valueText);

        if (value > 0) {
          // Try to get change from sibling or parent
          const changeText = $(el)
            .siblings('.change, .index-change, .change-value')
            .text()
            .trim();
          const changePercentText = $(el)
            .siblings('.change-percent, .pct-change')
            .text()
            .trim();

          indices.push({
            name,
            value,
            change: parseNum(changeText),
            changePercent: parseNum(changePercentText),
          });
        }
      });
    }

    // Also try parsing from text content
    if (indices.length === 0) {
      const bodyText = $('body').text();
      const nepseMatch = bodyText.match(/NEPSE\s*Index[:\s]*([\d,.]+)/i);
      if (nepseMatch) {
        indices.push({
          name: 'NEPSE',
          value: parseNum(nepseMatch[1]),
          change: 0,
          changePercent: 0,
        });
      }
    }

    return indices;
  }

  private async scrapeIndicesMerolagani(): Promise<MarketIndexData[]> {
    const { data: html } = await axios.get(MEROLAGANI_BASE_URL, {
      timeout: SCRAPE_TIMEOUT_MS,
      headers: { 'User-Agent': SCRAPER_USER_AGENT },
    });

    const $ = cheerio.load(html);
    const indices: MarketIndexData[] = [];

    // Merolagani often has an index ticker bar at the top
    $('.ticker, .index-bar, .market-ticker').each((_, el) => {
      const text = $(el).text();
      const matches = text.matchAll(/([\w\s]+Index)[:\s]*([\d,.]+)\s*\(?([+-]?[\d,.]+)\s*%?\)?/gi);
      for (const match of matches) {
        indices.push({
          name: match[1].trim(),
          value: parseNum(match[2]),
          change: 0,
          changePercent: parseNum(match[3]),
        });
      }
    });

    return indices;
  }

  // =========================================================================
  // NORMALISATION
  // =========================================================================

  /**
   * Normalise a raw scraped row into a `StockPriceData` object.
   * Handles the various field names each source uses.
   */
  private normaliseRow(
    raw: RawScrapedRow,
    source: ScraperSource,
  ): StockPriceData | null {
    const symbol = (raw.symbol ?? '').toString().trim().toUpperCase();
    if (!symbol || symbol.length < 2) return null;

    const close = parseNum(raw.close);
    const previousClose = parseNum(raw.previousClose);
    const rawChange = parseNum(raw.change);
    const rawChangePercent = parseNum(raw.changePercent);
    const change =
      raw.change !== undefined && raw.change !== null
        ? rawChange
        : close > 0 && previousClose > 0
          ? close - previousClose
          : 0;
    const changePercent =
      raw.changePercent !== undefined && raw.changePercent !== null
        ? rawChangePercent
        : previousClose > 0
          ? (change / previousClose) * 100
          : 0;

    return {
      symbol,
      companyName: raw.companyName?.trim() || raw.sector?.trim() || undefined,
      open: parseNum(raw.open, close),
      high: parseNum(raw.high, close),
      low: parseNum(raw.low, close),
      close,
      volume: parseNum(raw.volume),
      change: Math.round(change * 100) / 100,
      changePercent: Math.round(changePercent * 100) / 100,
      date: raw.date ?? todayNepal(),
      source,
    };
  }

  // =========================================================================
  // REDIS CACHING
  // =========================================================================

  /** Cache all live prices in individual keys + a combined list */
  private async cacheLivePrices(prices: StockPriceData[]): Promise<void> {
    try {
      // Cache each symbol individually as a JSON string
      const commands: Promise<any>[] = [];
      for (const p of prices) {
        commands.push(
          this.redis.set(`${REDIS_KEY_LIVE_PRICE}:${p.symbol}`, JSON.stringify(p), {
            ex: PRICE_CACHE_TTL,
          }),
        );
      }

      // Full list cache
      commands.push(
        this.redis.set(REDIS_KEY_STOCK_LIST, JSON.stringify(prices), {
          ex: STOCK_LIST_CACHE_TTL,
        }),
      );

      await Promise.all(commands);
      this.logger.debug(`Cached ${prices.length} live prices in Redis`);
    } catch (err: any) {
      this.logger.warn(`Redis cache write failed: ${err.message}`);
    }
  }

  /** Read all live prices from Redis */
  async getCachedLivePrices(): Promise<StockPriceData[]> {
    try {
      // First try the combined list
      const list = await this.redis.get<StockPriceData[]>(REDIS_KEY_STOCK_LIST);
      if (list) {
        const parsed = Array.isArray(list) ? list : JSON.parse(String(list));
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }

      // Fallback: scan individual keys
      const keys = await this.redis.keys(`${REDIS_KEY_LIVE_PRICE}:*`);
      if (keys.length === 0) return [];

      const results: StockPriceData[] = [];
      // Process in batches to avoid overwhelming Redis
      const batchSize = 20;
      for (let i = 0; i < keys.length; i += batchSize) {
        const batch = keys.slice(i, i + batchSize);
        const values = await Promise.all(
          batch.map((k) => this.redis.get<StockPriceData>(k)),
        );
        for (const v of values) {
          if (v && typeof v === 'object' && 'symbol' in v) {
            results.push(v);
          } else if (v && typeof v === 'string') {
            try {
              const parsed = JSON.parse(v);
              if (parsed && parsed.symbol) results.push(parsed);
            } catch { /* skip */ }
          }
        }
      }
      return results;
    } catch (err: any) {
      this.logger.warn(`Redis cache read failed: ${err.message}`);
      return [];
    }
  }

  /** Get a single cached stock price */
  async getCachedPrice(symbol: string): Promise<StockPriceData | null> {
    try {
      const cached = await this.redis.get<StockPriceData>(`${REDIS_KEY_LIVE_PRICE}:${symbol.toUpperCase()}`);
      if (cached && typeof cached === 'object' && 'symbol' in cached) {
        return cached;
      }
      if (cached && typeof cached === 'string') {
        try {
          const parsed = JSON.parse(cached);
          if (parsed && parsed.symbol) return parsed;
        } catch { /* skip */ }
      }
    } catch {
      // fall through
    }
    return null;
  }

  private async cacheMarketIndices(indices: MarketIndexData[]): Promise<void> {
    try {
      await this.redis.set(REDIS_KEY_MARKET_INDICES, JSON.stringify(indices), {
        ex: INDEX_CACHE_TTL,
      });
    } catch (err: any) {
      this.logger.warn(`Redis index cache failed: ${err.message}`);
    }
  }

  async getCachedMarketIndices(): Promise<MarketIndexData[]> {
    try {
      const cached = await this.redis.get<MarketIndexData[]>(
        REDIS_KEY_MARKET_INDICES,
      );
      return cached ?? [];
    } catch {
      return [];
    }
  }

  // =========================================================================
  // TURSO PERSISTENCE
  // =========================================================================

  /** Persist scraped prices to the stock_prices table (upsert) */
  private async persistToDatabase(
    prices: StockPriceData[],
    date: string,
  ): Promise<void> {
    if (!prices.length) return;

    for (const p of prices) {
      try {
        await this.db
          .insert(stockPrices)
          .values({
            symbol: p.symbol,
            date,
            open: p.open,
            high: p.high,
            low: p.low,
            close: p.close,
            volume: p.volume,
            change: p.change,
            changePercent: p.changePercent,
            source: p.source as 'nepse_alpha' | 'sharesansar' | 'merolagani',
          })
          .onConflictDoUpdate({
            target: [stockPrices.symbol, stockPrices.date],
            set: {
              open: p.open,
              high: p.high,
              low: p.low,
              close: p.close,
              volume: p.volume,
              change: p.change,
              changePercent: p.changePercent,
              source: p.source as 'nepse_alpha' | 'sharesansar' | 'merolagani',
            },
          });
      } catch (err: any) {
        this.logger.debug(
          `DB upsert failed for ${p.symbol}: ${err.message}`,
        );
      }
    }

    // Persist market indices as well
    const indices = await this.scrapeMarketIndices().catch(() => []);
    for (const idx of indices) {
      try {
        await this.db
          .insert(marketIndices)
          .values({
            name: idx.name,
            date,
            value: idx.value,
            change: idx.change,
            changePercent: idx.changePercent,
          })
          .onConflictDoUpdate({
            target: [marketIndices.name, marketIndices.date],
            set: {
              value: idx.value,
              change: idx.change,
              changePercent: idx.changePercent,
            },
          });
      } catch {
        // non-critical
      }
    }

    this.logger.log(`Persisted ${prices.length} prices + ${indices.length} indices to Turso`);
  }

  /** Convert a DB row to StockPriceData */
  private rowToStockPriceData(source: string) {
    return (row: any): StockPriceData => ({
      symbol: row.symbol,
      companyName: row.companyName ?? undefined,
      open: Number(row.open) ?? 0,
      high: Number(row.high) ?? 0,
      low: Number(row.low) ?? 0,
      close: Number(row.close) ?? 0,
      volume: Number(row.volume) ?? 0,
      change: Number(row.change) ?? 0,
      changePercent: Number(row.changePercent) ?? 0,
      date: row.date,
      source: source,
    });
  }

  // =========================================================================
  // PUBLIC QUERY METHODS
  // =========================================================================

  /** Get all live stock prices (scrape or cache) */
  async getAllLivePrices(): Promise<StockPriceData[]> {
    return this.scrapeAllLivePrices();
  }

  /** Get market indices (scrape or cache) */
  async getMarketIndices(): Promise<MarketIndexData[]> {
    // Check cache first
    const cached = await this.getCachedMarketIndices();
    if (cached.length > 0) return cached;

    return this.scrapeMarketIndices();
  }

  /** Get detailed info for a single stock */
  async getStockDetail(symbol: string): Promise<StockDetailData | null> {
    const upperSymbol = symbol.toUpperCase();

    // 1. Get current price
    let current = await this.getCachedPrice(upperSymbol);
    if (!current) {
      const all = await this.scrapeAllLivePrices();
      current = all.find((s) => s.symbol === upperSymbol) ?? null;
    }
    if (!current) {
      // Try DB as absolute last resort
      try {
        const rows = await this.db
          .select()
          .from(stockPrices)
          .where(eq(stockPrices.symbol, upperSymbol))
          .orderBy(desc(stockPrices.date))
          .limit(1);
        if (rows.length > 0) {
          current = this.rowToStockPriceData('database')(rows[0]);
        }
      } catch {
        // fall through
      }
    }
    if (!current) return null;

    // 2. Historical prices (default 30 days)
    const historicalPrices = await this.getHistoricalPrices(upperSymbol, 30);

    // 3. Calculate 52-week high/low from historical
    const allHistorical = await this.getHistoricalPrices(upperSymbol, 365);
    let week52High = current.close;
    let week52Low = current.close;
    for (const h of allHistorical) {
      if (h.high > week52High) week52High = h.high;
      if (h.low > 0 && h.low < week52Low) week52Low = h.low;
    }

    return {
      symbol: upperSymbol,
      companyName: current.companyName ?? upperSymbol,
      currentPrice: current.close,
      change: current.change,
      changePercent: current.changePercent,
      open: current.open,
      high: current.high,
      low: current.low,
      close: current.close,
      volume: current.volume,
      historicalPrices,
      week52High,
      week52Low,
    };
  }

  /** Get historical prices for a symbol over the last N days */
  async getHistoricalPrices(
    symbol: string,
    days: number,
  ): Promise<StockPriceData[]> {
    const key = `${REDIS_KEY_HISTORICAL}:${symbol.toUpperCase()}:${days}`;

    // Check Redis
    try {
      const cached = await this.redis.get<StockPriceData[]>(key);
      if (cached && cached.length > 0) return cached;
    } catch {
      // fall through
    }

    // Query Turso
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    const cutoffStr = cutoffDate.toISOString().split('T')[0];

    try {
      const rows = await this.db
        .select()
        .from(stockPrices)
        .where(
          and(
            eq(stockPrices.symbol, symbol.toUpperCase()),
            gte(stockPrices.date, cutoffStr),
          ),
        )
        .orderBy(desc(stockPrices.date))
        .limit(days);

      const result = rows.map(this.rowToStockPriceData('database'));

      // Cache the result
      if (result.length > 0) {
        await this.redis.set(key, JSON.stringify(result), {
          ex: HISTORY_CACHE_TTL,
        }).catch(() => {});
      }

      return result;
    } catch (err: any) {
      this.logger.warn(
        `Historical query failed for ${symbol}: ${err.message}`,
      );
      return [];
    }
  }

  /** Get top gainers and losers */
  async getTopGainersLosers(): Promise<TopGainersLosers> {
    const prices = await this.scrapeAllLivePrices();

    const sorted = [...prices].sort(
      (a, b) => b.changePercent - a.changePercent,
    );

    return {
      gainers: sorted
        .filter((s) => s.changePercent > 0)
        .slice(0, TOP_N_GAINERS_LOSERS),
      losers: sorted
        .filter((s) => s.changePercent < 0)
        .slice(0, TOP_N_GAINERS_LOSERS),
    };
  }

  /** Search stocks by symbol or company name */
  async searchStocks(query: string): Promise<StockPriceData[]> {
    const prices = await this.scrapeAllLivePrices();
    const q = query.toUpperCase().trim();

    if (!q) return prices.slice(0, 50);

    return prices.filter(
      (s) =>
        s.symbol.includes(q) ||
        (s.companyName && s.companyName.toUpperCase().includes(q)),
    );
  }

  /** Get sector-wise performance summary */
  async getSectorPerformance(): Promise<SectorPerformance[]> {
    // Check cache
    try {
      const cached = await this.redis.get<SectorPerformance[]>(
        REDIS_KEY_SECTOR,
      );
      if (cached && cached.length > 0) return cached;
    } catch {
      // fall through
    }

    const prices = await this.scrapeAllLivePrices();

    // Group by sector (if we have sector info) or group by first letter of symbol
    const sectorMap = new Map<string, StockPriceData[]>();

    for (const p of prices) {
      // Use companyName as a rough sector proxy if no explicit sector field
      // In production, this should come from a sectors table
      const sector = this.inferSector(p);
      const existing = sectorMap.get(sector) ?? [];
      existing.push(p);
      sectorMap.set(sector, existing);
    }

    const result: SectorPerformance[] = [];

    for (const [sector, stocks] of sectorMap) {
      const totalVolume = stocks.reduce((sum, s) => sum + s.volume, 0);
      const avgChange =
        stocks.reduce((sum, s) => sum + s.changePercent, 0) / stocks.length;

      const topGainer = [...stocks].sort(
        (a, b) => b.changePercent - a.changePercent,
      )[0];
      const topLoser = [...stocks].sort(
        (a, b) => a.changePercent - b.changePercent,
      )[0];

      result.push({
        sector,
        change: Math.round(avgChange * 100) / 100,
        changePercent: Math.round(avgChange * 100) / 100,
        volume: totalVolume,
        stockCount: stocks.length,
        topGainer: topGainer?.symbol,
        topLoser: topLoser?.symbol,
      });
    }

    // Sort by changePercent descending
    result.sort((a, b) => b.changePercent - a.changePercent);

    // Cache
    await this.redis
      .set(REDIS_KEY_SECTOR, JSON.stringify(result), {
        ex: SECTOR_CACHE_TTL,
      })
      .catch(() => {});

    return result;
  }

  /**
   * Rough sector inference from company name / symbol.
   * In production this should be driven by a proper sector mapping table.
   */
  private inferSector(stock: StockPriceData): string {
    const name = (stock.companyName ?? stock.symbol).toLowerCase();

    const sectorKeywords: Record<string, string[]> = {
      'Commercial Banking': ['bank', 'banking', 'finance'],
      'Development Bank': ['development bank', 'dev bank'],
      'Insurance': ['insurance', 'life', 'non-life'],
      'Microfinance': ['micro', 'microfinance'],
      'Hydropower': ['hydro', 'power', 'energy'],
      'Manufacturing': ['manufacturing', 'industries'],
      'Trading': ['trading', 'supply'],
      'Hotels & Tourism': ['hotel', 'resort', 'tourism'],
      'Investment': ['investment', 'capital', 'fund'],
      'Finance': ['finance', 'leasing'],
      'Mutual Fund': ['mutual fund', 'scheme'],
    };

    for (const [sector, keywords] of Object.entries(sectorKeywords)) {
      if (keywords.some((kw) => name.includes(kw))) return sector;
    }

    return 'Other';
  }

  // =========================================================================
  // SCHEDULED TASK
  // =========================================================================

  /**
   * Called by the Cron scheduler every 15 seconds during weekdays.
   * Only scrapes if the market is open.
   */
  @Cron('*/15 * * * 0-4', {
    name: 'market-scrape',
    timeZone: 'Asia/Kathmandu',
  })
  async scheduledScrape(): Promise<void> {
    if (!this.isMarketOpen()) {
      this.logger.debug('Market closed – skipping scheduled scrape');
      return;
    }

    this.logger.debug('Running scheduled scrape…');
    const prices = await this.scrapeAllLivePrices();
    this.logger.log(`Scheduled scrape completed – ${prices.length} stocks`);
  }
}