import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { MarketService } from './market.service';
import { WEBSOCKET_PRICE_INTERVAL_MS, WEBSOCKET_INDEX_INTERVAL_MS } from './market.constants';
import type { SubscribeMessage as SubscribeMsg, UnsubscribeMessage } from './market.types';

/**
 * Market WebSocket Gateway
 *
 * Namespace: `/market`
 *
 * Clients can:
 *   - Subscribe to specific symbols: `{ event: 'subscribe', symbols: ['NABIL', 'NBL'] }`
 *   - Unsubscribe:              `{ event: 'unsubscribe', symbols: ['NABIL'] }`
 *
 * Server emits:
 *   - `price_update`  – array of StockPriceData for subscribed symbols (every 15 s)
 *   - `index_update`  – array of MarketIndexData (every 60 s)
 *   - `market_status` – { isOpen: boolean } when market opens/closes
 */
@WebSocketGateway({
  cors: { origin: '*' },
  namespace: '/market',
})
export class MarketGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(MarketGateway.name);

  @WebSocketServer()
  server!: Server;

  /** Map: socket id → Set of subscribed symbols */
  private subscriptions = new Map<string, Set<string>>();

  /** Active interval timers */
  private priceInterval: ReturnType<typeof setInterval> | null = null;
  private indexInterval: ReturnType<typeof setInterval> | null = null;

  /** Track market-open state to detect transitions */
  private wasMarketOpen = false;

  constructor(private readonly marketService: MarketService) {}

  // -----------------------------------------------------------------------
  // Lifecycle
  // -----------------------------------------------------------------------

  afterInit() {
    this.logger.log('✅ Market WebSocket gateway initialised on /market');
    this.startIntervals();
  }

  handleConnection(client: Socket) {
    this.logger.log(`🔌 Client connected: ${client.id}`);
    this.subscriptions.set(client.id, new Set());

    // Send current market status on connect
    client.emit('market_status', {
      isOpen: this.marketService.isMarketOpen(),
    });
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`🔌 Client disconnected: ${client.id}`);
    this.subscriptions.delete(client.id);
  }

  // -----------------------------------------------------------------------
  // Client messages
  // -----------------------------------------------------------------------

  @SubscribeMessage('subscribe')
  handleSubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: SubscribeMsg,
  ) {
    if (!payload?.symbols || !Array.isArray(payload.symbols)) return;

    const subs = this.subscriptions.get(client.id) ?? new Set<string>();
    for (const sym of payload.symbols) {
      subs.add(sym.toUpperCase());
    }
    this.subscriptions.set(client.id, subs);

    this.logger.debug(
      `${client.id} subscribed to: [${[...subs].join(', ')}]`,
    );

    // Immediately send current prices for the newly subscribed symbols
    this.sendPricesToClient(client, [...payload.symbols]);
  }

  @SubscribeMessage('unsubscribe')
  handleUnsubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: UnsubscribeMessage,
  ) {
    if (!payload?.symbols || !Array.isArray(payload.symbols)) return;

    const subs = this.subscriptions.get(client.id);
    if (!subs) return;

    for (const sym of payload.symbols) {
      subs.delete(sym.toUpperCase());
    }

    this.logger.debug(
      `${client.id} unsubscribed from: [${payload.symbols.join(', ')}]`,
    );
  }

  // -----------------------------------------------------------------------
  // Interval management
  // -----------------------------------------------------------------------

  /** Start periodic price & index broadcasts */
  private startIntervals() {
    // Price updates every 15 seconds
    this.priceInterval = setInterval(() => {
      this.broadcastPriceUpdates().catch((err) =>
        this.logger.debug(`Price broadcast error: ${err.message}`),
      );
    }, WEBSOCKET_PRICE_INTERVAL_MS);

    // Index updates every 60 seconds
    this.indexInterval = setInterval(() => {
      this.broadcastIndexUpdates().catch((err) =>
        this.logger.debug(`Index broadcast error: ${err.message}`),
      );
    }, WEBSOCKET_INDEX_INTERVAL_MS);

    this.logger.log(
      `Intervals started – prices: ${WEBSOCKET_PRICE_INTERVAL_MS}ms, indices: ${WEBSOCKET_INDEX_INTERVAL_MS}ms`,
    );
  }

  /** Stop all intervals (e.g. on module destroy) */
  stopIntervals() {
    if (this.priceInterval) {
      clearInterval(this.priceInterval);
      this.priceInterval = null;
    }
    if (this.indexInterval) {
      clearInterval(this.indexInterval);
      this.indexInterval = null;
    }
    this.logger.log('Intervals stopped');
  }

  // -----------------------------------------------------------------------
  // Broadcasting
  // -----------------------------------------------------------------------

  /** Broadcast price updates – during market hours only, to subscribed clients */
  private async broadcastPriceUpdates(): Promise<void> {
    const isOpen = this.marketService.isMarketOpen();

    // Detect market state transitions
    if (isOpen !== this.wasMarketOpen) {
      this.wasMarketOpen = isOpen;
      this.server.emit('market_status', { isOpen });
      this.logger.log(`Market ${isOpen ? 'OPENED' : 'CLOSED'}`);
    }

    // Outside market hours, skip price broadcasts (still send index updates)
    if (!isOpen) return;

    // Collect all unique symbols any client is subscribed to
    const allSymbols = this.getAllSubscribedSymbols();
    if (allSymbols.length === 0) return;

    // Fetch live prices (uses cache if available)
    const allPrices = await this.marketService.getAllLivePrices();

    // Build a lookup map
    const priceMap = new Map<string, typeof allPrices[0]>();
    for (const p of allPrices) {
      priceMap.set(p.symbol, p);
    }

    // Send each client only their subscribed symbols
    for (const [clientId, symbols] of this.subscriptions) {
      const client = this.server.sockets.sockets.get(clientId);
      if (!client) continue;

      const clientPrices = [...symbols]
        .map((sym) => priceMap.get(sym))
        .filter(Boolean);

      if (clientPrices.length > 0) {
        client.emit('price_update', {
          type: 'price_update',
          data: clientPrices,
          timestamp: new Date().toISOString(),
        });
      }
    }
  }

  /** Send a one-shot price update to a specific client */
  private async sendPricesToClient(client: Socket, symbols: string[]): Promise<void> {
    try {
      const allPrices = await this.marketService.getAllLivePrices();
      const priceMap = new Map<string, typeof allPrices[0]>();
      for (const p of allPrices) {
        priceMap.set(p.symbol, p);
      }

      const clientPrices = symbols
        .map((s) => priceMap.get(s.toUpperCase()))
        .filter(Boolean);

      if (clientPrices.length > 0) {
        client.emit('price_update', {
          type: 'price_update',
          data: clientPrices,
          timestamp: new Date().toISOString(),
        });
      }
    } catch (err: any) {
      this.logger.debug(`Immediate price send failed: ${err.message}`);
    }
  }

  /** Broadcast market indices to all connected clients */
  private async broadcastIndexUpdates(): Promise<void> {
    // Only send if there are connected clients
    if (this.subscriptions.size === 0) return;

    try {
      const indices = await this.marketService.getMarketIndices();
      if (indices.length > 0) {
        this.server.emit('index_update', {
          type: 'index_update',
          data: indices,
          timestamp: new Date().toISOString(),
        });
      }
    } catch (err: any) {
      this.logger.debug(`Index broadcast failed: ${err.message}`);
    }
  }

  // -----------------------------------------------------------------------
  // Helpers
  // -----------------------------------------------------------------------

  /** Collect the union of all subscribed symbols across all clients */
  private getAllSubscribedSymbols(): string[] {
    const seen = new Set<string>();
    for (const symbols of this.subscriptions.values()) {
      for (const s of symbols) seen.add(s);
    }
    return [...seen];
  }
}