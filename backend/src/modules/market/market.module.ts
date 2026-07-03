import { Module } from '@nestjs/common';
import { MarketController } from './market.controller';
import { MarketService } from './market.service';
import { MarketGateway } from './market.gateway';

/**
 * Market Data Module
 *
 * Provides live stock price scraping, caching, and real-time WebSocket
 * streaming for the Neptrack portfolio management application.
 *
 * The scheduled scrape runs every 15 seconds on Sun–Thu (Nepal time)
 * via the @Cron decorator on MarketService.scheduledScrape().
 * ScheduleModule is imported at the root AppModule level.
 */
@Module({
  controllers: [MarketController],
  providers: [MarketService, MarketGateway],
  exports: [MarketService, MarketGateway],
})
export class MarketModule {}