export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  isVerified: boolean;
}

export interface Portfolio {
  id: string;
  name: string;
  description?: string;
  isDefault: boolean;
  color?: string;
  totalInvested: number;
  currentValue: number;
  pnl: number;
  pnlPercent: number;
  holdingsCount: number;
  createdAt: string;
}

export interface Holding {
  id: string;
  portfolioId: string;
  symbol: string;
  companyName?: string;
  sector?: string;
  quantity: number;
  buyPrice: number;
  currentPrice: number;
  totalInvested: number;
  currentValue: number;
  pnl: number;
  pnlPercent: number;
  change: number;
  changePercent: number;
}

export interface StockPrice {
  symbol: string;
  companyName?: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  change: number;
  changePercent: number;
}

export interface MarketIndex {
  name: string;
  value: number;
  change: number;
  changePercent: number;
}

export interface Alert {
  id: string;
  symbol: string;
  alertType: 'above' | 'below' | 'percent_change';
  targetPrice?: number;
  targetPercent?: number;
  currentPrice: number;
  isTriggered: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface WatchlistItem {
  id: string;
  symbol: string;
  groupName: string;
  currentPrice: number;
  change: number;
  changePercent: number;
  notes?: string;
}

export interface Transaction {
  id: string;
  type: 'buy' | 'sell' | 'dividend';
  quantity: number;
  price: number;
  totalAmount: number;
  fees: number;
  date: string;
  notes?: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
  accessToken: string | null;
  refreshToken: string | null;
}

export interface PortfolioState {
  portfolios: Portfolio[];
  selectedPortfolio: Portfolio | null;
  holdings: Holding[];
  transactions: Transaction[];
  loading: boolean;
  error: string | null;
}

export interface MarketState {
  prices: Record<string, StockPrice>;
  indices: MarketIndex[];
  searchResults: StockPrice[];
  gainers: StockPrice[];
  losers: StockPrice[];
  loading: boolean;
  error: string | null;
  isMarketOpen: boolean;
}

export interface AlertsState {
  alerts: Alert[];
  loading: boolean;
  error: string | null;
}

export interface WatchlistState {
  items: WatchlistItem[];
  groups: string[];
  loading: boolean;
  error: string | null;
}