import api from './api';
import { StockPrice, MarketIndex } from '@/types';

export const market_service = {
  async getLivePrices(): Promise<Record<string, StockPrice>> {
    const { data } = await api.get('/market/prices');
    return data;
  },

  async getIndices(): Promise<MarketIndex[]> {
    const { data } = await api.get('/market/indices');
    return data;
  },

  async getStockDetail(symbol: string): Promise<StockPrice> {
    const { data } = await api.get(`/market/stock/${symbol}`);
    return data;
  },

  async getHistoricalPrices(
    symbol: string,
    days: number = 30,
  ): Promise<{ date: string; close: number; volume: number }[]> {
    const { data } = await api.get(
      `/market/stock/${symbol}/history?days=${days}`,
    );
    return data;
  },

  async getGainers(): Promise<StockPrice[]> {
    const { data } = await api.get('/market/gainers');
    return data;
  },

  async getLosers(): Promise<StockPrice[]> {
    const { data } = await api.get('/market/losers');
    return data;
  },

  async searchStocks(query: string): Promise<StockPrice[]> {
    const { data } = await api.get(`/market/search?q=${encodeURIComponent(query)}`);
    return data;
  },

  async getSectors(): Promise<
    { name: string; change: number; changePercent: number }[]
  > {
    const { data } = await api.get('/market/sectors');
    return data;
  },

  async getMarketStatus(): Promise<{ isOpen: boolean; nextOpen?: string }> {
    const { data } = await api.get('/market/status');
    return data;
  },
};