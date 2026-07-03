import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { WatchlistService } from './watchlist.service';
import {
  AddToWatchlistDto,
  UpdateWatchlistDto,
} from './watchlist.dto';

@Controller('watchlist')
@UseGuards(JwtAuthGuard)
export class WatchlistController {
  constructor(private readonly watchlistService: WatchlistService) {}

  @Post()
  add(
    @CurrentUser('id') userId: string,
    @Body() dto: AddToWatchlistDto,
  ) {
    return this.watchlistService.addToWatchlist(userId, dto);
  }

  @Get()
  findAll(@CurrentUser('id') userId: string) {
    return this.watchlistService.getWatchlist(userId);
  }

  @Get('groups')
  getGroups(@CurrentUser('id') userId: string) {
    return this.watchlistService.getWatchlistGroups(userId);
  }

  @Put(':id')
  update(
    @CurrentUser('id') userId: string,
    @Param('id') watchlistId: string,
    @Body() dto: UpdateWatchlistDto,
  ) {
    return this.watchlistService.updateWatchlistItem(
      userId,
      watchlistId,
      dto,
    );
  }

  @Delete(':id')
  remove(
    @CurrentUser('id') userId: string,
    @Param('id') watchlistId: string,
  ) {
    return this.watchlistService.removeFromWatchlist(userId, watchlistId);
  }
}