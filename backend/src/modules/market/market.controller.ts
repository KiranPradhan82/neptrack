import {
  Controller,
  Get,
  Param,
  Query,
  Logger,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { MarketService } from './market.service';
import { DEFAULT_HISTORY_DAYS, MAX_HISTORY_DAYS, TOP_N_GAINERS_LOSERS } from './market.constants';

/**
 * Market Controller
 *
 * All endpoints are public – market data does not require authentication.
 * Routes are scoped under `api/v1/market`.
 */
@Controller('market')
export class MarketController {
  private readonly logger = new Logger(MarketController.name);

  constructor(private readonly marketService: MarketService) {}

  // -----------------------------------------------------------------------
  // GET /api/v1/market/prices
  // -----------------------------------------------------------------------
  @Get('prices')
  async getAllPrices() {
    try {
      const prices = await this.marketService.getAllLivePrices();
      return {
        success: true,
        count: prices.length,
        data: prices,
        timestamp: new Date().toISOString(),
      };
    } catch (err: any) {
      this.logger.error(`GET /prices failed: ${err.message}`);
      throw new HttpException(
        { success: false, message: 'Failed to fetch live prices' },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }

  // -----------------------------------------------------------------------
  // GET /api/v1/market/indices
  // -----------------------------------------------------------------------
  @Get('indices')
  async getIndices() {
    try {
      const indices = await this.marketService.getMarketIndices();
      return {
        success: true,
        count: indices.length,
        data: indices,
        timestamp: new Date().toISOString(),
      };
    } catch (err: any) {
      this.logger.error(`GET /indices failed: ${err.message}`);
      throw new HttpException(
        { success: false, message: 'Failed to fetch market indices' },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }

  // -----------------------------------------------------------------------
  // GET /api/v1/market/stock/:symbol
  // -----------------------------------------------------------------------
  @Get('stock/:symbol')
  async getStockDetail(@Param('symbol') symbol: string) {
    try {
      const detail = await this.marketService.getStockDetail(symbol);
      if (!detail) {
        throw new HttpException(
          { success: false, message: `Stock "${symbol}" not found` },
          HttpStatus.NOT_FOUND,
        );
      }
      return { success: true, data: detail, timestamp: new Date().toISOString() };
    } catch (err: any) {
      if (err instanceof HttpException) throw err;
      this.logger.error(`GET /stock/${symbol} failed: ${err.message}`);
      throw new HttpException(
        { success: false, message: `Failed to fetch stock detail for "${symbol}"` },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }

  // -----------------------------------------------------------------------
  // GET /api/v1/market/stock/:symbol/history?days=30
  // -----------------------------------------------------------------------
  @Get('stock/:symbol/history')
  async getHistory(
    @Param('symbol') symbol: string,
    @Query('days') days?: string,
  ) {
    let parsedDays = DEFAULT_HISTORY_DAYS;
    if (days) {
      parsedDays = parseInt(days, 10);
      if (isNaN(parsedDays) || parsedDays < 1) parsedDays = DEFAULT_HISTORY_DAYS;
      if (parsedDays > MAX_HISTORY_DAYS) parsedDays = MAX_HISTORY_DAYS;
    }

    try {
      const history = await this.marketService.getHistoricalPrices(
        symbol,
        parsedDays,
      );
      return {
        success: true,
        symbol: symbol.toUpperCase(),
        days: parsedDays,
        count: history.length,
        data: history,
        timestamp: new Date().toISOString(),
      };
    } catch (err: any) {
      this.logger.error(`GET /stock/${symbol}/history failed: ${err.message}`);
      throw new HttpException(
        { success: false, message: `Failed to fetch history for "${symbol}"` },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }

  // -----------------------------------------------------------------------
  // GET /api/v1/market/gainers
  // -----------------------------------------------------------------------
  @Get('gainers')
  async getGainers() {
    try {
      const { gainers } = await this.marketService.getTopGainersLosers();
      return {
        success: true,
        count: gainers.length,
        data: gainers,
        timestamp: new Date().toISOString(),
      };
    } catch (err: any) {
      this.logger.error(`GET /gainers failed: ${err.message}`);
      throw new HttpException(
        { success: false, message: 'Failed to fetch top gainers' },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }

  // -----------------------------------------------------------------------
  // GET /api/v1/market/losers
  // -----------------------------------------------------------------------
  @Get('losers')
  async getLosers() {
    try {
      const { losers } = await this.marketService.getTopGainersLosers();
      return {
        success: true,
        count: losers.length,
        data: losers,
        timestamp: new Date().toISOString(),
      };
    } catch (err: any) {
      this.logger.error(`GET /losers failed: ${err.message}`);
      throw new HttpException(
        { success: false, message: 'Failed to fetch top losers' },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }

  // -----------------------------------------------------------------------
  // GET /api/v1/market/search?q=nabil
  // -----------------------------------------------------------------------
  @Get('search')
  async searchStocks(@Query('q') query?: string) {
    if (!query || query.trim().length === 0) {
      throw new HttpException(
        { success: false, message: 'Query parameter "q" is required' },
        HttpStatus.BAD_REQUEST,
      );
    }

    try {
      const results = await this.marketService.searchStocks(query);
      return {
        success: true,
        query: query.trim(),
        count: results.length,
        data: results,
        timestamp: new Date().toISOString(),
      };
    } catch (err: any) {
      this.logger.error(`GET /search?q=${query} failed: ${err.message}`);
      throw new HttpException(
        { success: false, message: 'Search failed' },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }

  // -----------------------------------------------------------------------
  // GET /api/v1/market/sectors
  // -----------------------------------------------------------------------
  @Get('sectors')
  async getSectors() {
    try {
      const sectors = await this.marketService.getSectorPerformance();
      return {
        success: true,
        count: sectors.length,
        data: sectors,
        timestamp: new Date().toISOString(),
      };
    } catch (err: any) {
      this.logger.error(`GET /sectors failed: ${err.message}`);
      throw new HttpException(
        { success: false, message: 'Failed to fetch sector data' },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }

  // -----------------------------------------------------------------------
  // GET /api/v1/market/status
  // -----------------------------------------------------------------------
  @Get('status')
  getMarketStatus() {
    const status = this.marketService.getMarketStatus();
    return {
      success: true,
      data: status,
      timestamp: new Date().toISOString(),
    };
  }
}