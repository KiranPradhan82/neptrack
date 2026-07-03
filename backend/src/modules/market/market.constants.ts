/**
 * Market Module Constants
 *
 * Centralised configuration values for the scraping pipeline.
 */

// ---------------------------------------------------------------------------
// Scraper source identifiers
// ---------------------------------------------------------------------------
export const SCRAPER_SOURCES = ['nepse_alpha', 'sharesansar', 'merolagani'] as const;
export type ScraperSource = (typeof SCRAPER_SOURCES)[number];

// ---------------------------------------------------------------------------
// Timezone
// ---------------------------------------------------------------------------
export const NEPSE_TIMEZONE = 'Asia/Kathmandu';

/** Market hours in Nepal Standard Time (UTC+5:45) */
export const MARKET_OPEN_HOUR = 11; // 11:00 AM NST
export const MARKET_OPEN_MINUTE = 0;
export const MARKET_CLOSE_HOUR = 15; // 3:00 PM NST
export const MARKET_CLOSE_MINUTE = 0;

/** NEPSE trading days: Sunday = 0 … Thursday = 4 (in Nepal) */
export const MARKET_OPEN_DAYS = [0, 1, 2, 3, 4] as const; // Sun-Thu

// ---------------------------------------------------------------------------
// Cache TTLs (seconds)
// ---------------------------------------------------------------------------
/** Live price cache – very short to keep data fresh during trading */
export const PRICE_CACHE_TTL = 15; // seconds

/** Market indices cache */
export const INDEX_CACHE_TTL = 60; // seconds

/** Historical price query cache */
export const HISTORY_CACHE_TTL = 300; // 5 minutes

/** Full stock list cache */
export const STOCK_LIST_CACHE_TTL = 86400; // 24 hours

/** Sector performance cache */
export const SECTOR_CACHE_TTL = 60; // seconds

// ---------------------------------------------------------------------------
// Scraping timing
// ---------------------------------------------------------------------------
/** How often the scheduled task scrapes live prices */
export const SCRAPE_INTERVAL_MS = 15_000; // 15 seconds

/** Timeout for every individual HTTP request */
export const SCRAPE_TIMEOUT_MS = 5_000; // 5 seconds

/** Delay between consecutive requests to the same host (rate-limit) */
export const RATE_LIMIT_DELAY_MS = 1_000; // 1 second

// ---------------------------------------------------------------------------
// Redis key prefixes
// ---------------------------------------------------------------------------
export const REDIS_KEY_LIVE_PRICE = 'live_prices';
export const REDIS_KEY_MARKET_INDICES = 'market_indices';
export const REDIS_KEY_STOCK_LIST = 'stock_list';
export const REDIS_KEY_HISTORICAL = 'historical';
export const REDIS_KEY_SECTOR = 'sector_performance';

// ---------------------------------------------------------------------------
// Scraper URLs
// ---------------------------------------------------------------------------
export const NEPSE_ALPHA_BASE_URL = 'https://nepsealpha.com';
export const NEPSE_ALPHA_API_URL = 'https://nepsealpha.com/api/stocks';
export const NEPSE_ALPHA_LIVE_URL = 'https://nepsealpha.com/api/live';

export const SHARESANSAR_BASE_URL = 'https://sharesansar.com';
export const SHARESANSAR_STOCK_PRICE_URL =
  'https://sharesansar.com/stock-price';

export const MEROLAGANI_BASE_URL = 'https://merolagani.com';
export const MEROLAGANI_STOCK_URL =
  'https://merolagani.com/stockdetail';

export const NEPSE_API_BASE = 'https://www.nepalstock.com';
export const NEPSE_API_TODAY_PRICE = 'https://www.nepalstock.com/api/todayprice';

// ---------------------------------------------------------------------------
// Misc
// ---------------------------------------------------------------------------
export const TOP_N_GAINERS_LOSERS = 10;
export const DEFAULT_HISTORY_DAYS = 30;
export const MAX_HISTORY_DAYS = 365;
export const WEBSOCKET_PRICE_INTERVAL_MS = 15_000;
export const WEBSOCKET_INDEX_INTERVAL_MS = 60_000;

/** User-Agent header sent by the scraper */
export const SCRAPER_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36';