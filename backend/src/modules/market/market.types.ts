/**
 * Market Data Types for Neptrack
 *
 * All interfaces and type definitions used across the market module.
 */

/** Raw stock price data returned from scrapers or cache */
export interface StockPriceData {
  symbol: string;
  companyName?: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  change: number;
  changePercent: number;
  date: string;
  source: string;
}

/** Market index data (NEPSE, Sensitive, Float, etc.) */
export interface MarketIndexData {
  name: string;
  value: number;
  change: number;
  changePercent: number;
}

/** Detailed stock view with historical context */
export interface StockDetailData {
  symbol: string;
  companyName: string;
  sector?: string;
  currentPrice: number;
  change: number;
  changePercent: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  historicalPrices: StockPriceData[];
  week52High: number;
  week52Low: number;
}

/** Top gainers and losers grouped together */
export interface TopGainersLosers {
  gainers: StockPriceData[];
  losers: StockPriceData[];
}

/** Sector-level performance summary */
export interface SectorPerformance {
  sector: string;
  change: number;
  changePercent: number;
  volume: number;
  stockCount: number;
  topGainer?: string;
  topLoser?: string;
}

/** Market status information */
export interface MarketStatus {
  isOpen: boolean;
  nextOpen?: string;
  status: 'open' | 'closed' | 'holiday';
  message: string;
}

/** Internal representation used by scrapers before normalisation */
export interface RawScrapedRow {
  symbol: string;
  companyName?: string;
  open?: string | number;
  high?: string | number;
  low?: string | number;
  close?: string | number;
  volume?: string | number;
  change?: string | number;
  changePercent?: string | number;
  previousClose?: string | number;
  date?: string;
  sector?: string;
}

/** WebSocket subscribe message from client */
export interface SubscribeMessage {
  event: 'subscribe';
  symbols: string[];
}

/** WebSocket unsubscribe message from client */
export interface UnsubscribeMessage {
  event: 'unsubscribe';
  symbols: string[];
}

/** Price update payload emitted over WebSocket */
export interface PriceUpdatePayload {
  type: 'price_update';
  data: StockPriceData[];
  timestamp: string;
}

/** Index update payload emitted over WebSocket */
export interface IndexUpdatePayload {
  type: 'index_update';
  data: MarketIndexData[];
  timestamp: string;
}

/** Scraper source identifier */
export type ScraperSource = 'nepse_alpha' | 'sharesansar' | 'merolagani';

/** Result from an individual scraper attempt */
export interface ScraperResult {
  source: ScraperSource;
  success: boolean;
  data?: StockPriceData[];
  error?: string;
  durationMs: number;
}