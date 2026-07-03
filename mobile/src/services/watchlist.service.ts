import api from './api';
import { WatchlistItem } from '@/types';

export const watchlist_service = {
  async getWatchlist(): Promise<WatchlistItem[]> {
    const { data } = await api.get('/watchlist');
    return data;
  },

  async addToWatchlist(payload: {
    symbol: string;
    groupName?: string;
    notes?: string;
  }): Promise<WatchlistItem> {
    const { data } = await api.post('/watchlist', payload);
    return data;
  },

  async removeFromWatchlist(id: string): Promise<void> {
    await api.delete(`/watchlist/${id}`);
  },

  async getGroups(): Promise<string[]> {
    const { data } = await api.get('/watchlist/groups');
    return data;
  },

  async updateWatchlistItem(
    id: string,
    payload: Partial<Pick<WatchlistItem, 'groupName' | 'notes'>>,
  ): Promise<WatchlistItem> {
    const { data } = await api.patch(`/watchlist/${id}`, payload);
    return data;
  },
};