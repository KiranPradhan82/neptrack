import { io, Socket } from 'socket.io-client';
import store from '@/store/store';
import { updatePrice, updateIndex, setMarketOpen } from '@/store/slices/marketSlice';
import { updateHoldingPrice } from '@/store/slices/portfolioSlice';
import { StockPrice, MarketIndex } from '@/types';

const WS_URL = 'http://localhost:3000';

class SocketService {
  private socket: Socket | null = null;
  private subscribedSymbols: Set<string> = new Set();

  connect(token?: string): void {
    if (this.socket?.connected) return;

    this.socket = io(WS_URL, {
      transports: ['websocket'],
      auth: token ? { token } : undefined,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });

    this.socket.on('connect', () => {
      console.log('[Socket] Connected');
      // Re-subscribe to symbols
      if (this.subscribedSymbols.size > 0) {
        this.socket?.emit('subscribe', { symbols: [...this.subscribedSymbols] });
      }
    });

    this.socket.on('disconnect', (reason) => {
      console.log('[Socket] Disconnected:', reason);
    });

    this.socket.on('connect_error', (error) => {
      console.warn('[Socket] Connection error:', error.message);
    });

    this.socket.on('price_update', (payload: { data: StockPrice[] }) => {
      if (payload?.data) {
        payload.data.forEach((price) => {
          store.dispatch(updatePrice(price));
          store.dispatch(
            updateHoldingPrice({
              symbol: price.symbol,
              price: price.close,
              change: price.change,
              changePercent: price.changePercent,
            }),
          );
        });
      }
    });

    this.socket.on('index_update', (payload: { data: MarketIndex[] }) => {
      if (payload?.data) {
        payload.data.forEach((idx) => store.dispatch(updateIndex(idx)));
      }
    });

    this.socket.on('market_status', (data: { isOpen: boolean }) => {
      store.dispatch(setMarketOpen(data.isOpen));
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.subscribedSymbols.clear();
    }
  }

  subscribe(symbols: string[]): void {
    if (!this.socket?.connected) return;
    const newSymbols = symbols.filter((s) => !this.subscribedSymbols.has(s));
    if (newSymbols.length === 0) return;
    newSymbols.forEach((s) => this.subscribedSymbols.add(s));
    this.socket?.emit('subscribe', { symbols: newSymbols });
  }

  unsubscribe(symbols: string[]): void {
    if (!this.socket?.connected) return;
    symbols.forEach((symbol) => this.subscribedSymbols.delete(symbol));
    this.socket?.emit('unsubscribe', { symbols });
  }

  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }
}

export const socketService = new SocketService();
export default socketService;