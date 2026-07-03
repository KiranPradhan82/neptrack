import api from './api';
import { Alert } from '@/types';

export const alert_service = {
  async getAlerts(): Promise<Alert[]> {
    const { data } = await api.get('/alerts');
    return data;
  },

  async createAlert(payload: {
    symbol: string;
    alertType: 'above' | 'below' | 'percent_change';
    targetPrice?: number;
    targetPercent?: number;
  }): Promise<Alert> {
    const { data } = await api.post('/alerts', payload);
    return data;
  },

  async updateAlert(
    id: string,
    payload: Partial<Alert>,
  ): Promise<Alert> {
    const { data } = await api.patch(`/alerts/${id}`, payload);
    return data;
  },

  async deleteAlert(id: string): Promise<void> {
    await api.delete(`/alerts/${id}`);
  },

  async getAlertHistory(): Promise<
    { alertId: string; triggeredAt: string; price: number }[]
  > {
    const { data } = await api.get('/alerts/history');
    return data;
  },
};