import api from './api';
import { Portfolio, Holding, Transaction } from '@/types';

export const portfolio_service = {
  async getPortfolios(): Promise<Portfolio[]> {
    const { data } = await api.get('/portfolios');
    return data;
  },

  async getPortfolio(
    id: string,
  ): Promise<{ portfolio: Portfolio; holdings: Holding[]; transactions: Transaction[] }> {
    const { data } = await api.get(`/portfolios/${id}`);
    return data;
  },

  async createPortfolio(payload: {
    name: string;
    description?: string;
    color?: string;
    isDefault?: boolean;
  }): Promise<Portfolio> {
    const { data } = await api.post('/portfolios', payload);
    return data;
  },

  async updatePortfolio(
    id: string,
    payload: Partial<Pick<Portfolio, 'name' | 'description' | 'color' | 'isDefault'>>,
  ): Promise<Portfolio> {
    const { data } = await api.put(`/portfolios/${id}`, payload);
    return data;
  },

  async deletePortfolio(id: string): Promise<void> {
    await api.delete(`/portfolios/${id}`);
  },

  async getHoldings(portfolioId: string): Promise<Holding[]> {
    const { data } = await api.get(`/portfolios/${portfolioId}/holdings`);
    return data;
  },

  async addHolding(
    portfolioId: string,
    payload: {
      symbol: string;
      companyName?: string;
      sector?: string;
      quantity: number;
      buyPrice: number;
      buyDate?: string;
      notes?: string;
    },
  ): Promise<Holding> {
    const { data } = await api.post(
      `/portfolios/${portfolioId}/holdings`,
      payload,
    );
    return data;
  },

  async getHoldingById(holdingId: string): Promise<Holding> {
    const { data } = await api.get(`/holdings/${holdingId}`);
    return data;
  },

  async updateHolding(
    holdingId: string,
    payload: { quantity?: number; buyPrice?: number; notes?: string },
  ): Promise<Holding> {
    const { data } = await api.put(`/holdings/${holdingId}`, payload);
    return data;
  },

  async deleteHolding(holdingId: string): Promise<void> {
    await api.delete(`/holdings/${holdingId}`);
  },

  async getTransactions(holdingId: string): Promise<Transaction[]> {
    const { data } = await api.get(`/holdings/${holdingId}/transactions`);
    return data;
  },

  async addTransaction(
    holdingId: string,
    payload: {
      type: 'buy' | 'sell' | 'dividend';
      quantity: number;
      price: number;
      fees?: number;
      date: string;
      notes?: string;
    },
  ): Promise<Transaction> {
    const { data } = await api.post(
      `/holdings/${holdingId}/transactions`,
      payload,
    );
    return data;
  },

  async getAnalytics(portfolioId: string) {
    const { data } = await api.get(`/portfolios/${portfolioId}/analytics`);
    return data;
  },

  async exportCSV(portfolioId: string): Promise<string> {
    const { data } = await api.get(`/portfolios/${portfolioId}/export/csv`, {
      responseType: 'text',
    });
    return data;
  },

  async exportPDF(portfolioId: string): Promise<Blob> {
    const { data } = await api.get(`/portfolios/${portfolioId}/export/pdf`, {
      responseType: 'blob',
    });
    return data;
  },
};