import api from './api';
import { User } from '@/types';

interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export const auth_service = {
  async register(
    name: string,
    email: string,
    password: string,
  ): Promise<AuthResponse> {
    const { data } = await api.post('/auth/register', { name, email, password });
    return data;
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    const { data } = await api.post('/auth/login', { email, password });
    return data;
  },

  async loginWithBiometric(): Promise<AuthResponse> {
    const { data } = await api.post('/auth/biometric');
    return data;
  },

  async refreshToken(): Promise<{ accessToken: string; refreshToken: string }> {
    const state = await import('@/store/store').then((m) => m.default.getState());
    const { data } = await api.post('/auth/refresh', {
      refreshToken: state.auth.refreshToken,
    });
    return data;
  },

  async logout(): Promise<void> {
    try {
      await api.post('/auth/logout');
    } catch {
      // Silently fail
    }
  },

  async forgotPassword(email: string): Promise<{ message: string }> {
    const { data } = await api.post('/auth/forgot-password', { email });
    return data;
  },

  async resetPassword(
    token: string,
    password: string,
  ): Promise<{ message: string }> {
    const { data } = await api.post('/auth/reset-password', {
      token,
      password,
    });
    return data;
  },

  async getProfile(): Promise<User> {
    const { data } = await api.get('/auth/me');
    return data;
  },

  async updateProfile(
    updates: Partial<Pick<User, 'name' | 'email' | 'phone' | 'avatar'>>,
  ): Promise<User> {
    const { data } = await api.patch('/auth/me', updates);
    return data;
  },

  async registerFcmToken(fcmToken: string, platform: 'ios' | 'android'): Promise<void> {
    await api.post('/notifications/fcm-token', { token: fcmToken, platform });
  },
};