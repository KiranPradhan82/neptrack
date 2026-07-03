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
import { HoldingsService } from './holdings.service';
import {
  AddHoldingDto,
  UpdateHoldingDto,
  AddTransactionDto,
} from './holdings.dto';

@Controller()
@UseGuards(JwtAuthGuard)
export class HoldingsController {
  constructor(private readonly holdingsService: HoldingsService) {}

  @Post('portfolios/:portfolioId/holdings')
  addHolding(
    @CurrentUser('id') userId: string,
    @Param('portfolioId') portfolioId: string,
    @Body() dto: AddHoldingDto,
  ) {
    return this.holdingsService.addHolding(userId, portfolioId, dto);
  }

  @Get('portfolios/:portfolioId/holdings')
  getHoldings(@Param('portfolioId') portfolioId: string) {
    return this.holdingsService.getHoldings(portfolioId);
  }

  @Get('holdings/:id')
  getHoldingById(
    @CurrentUser('id') userId: string,
    @Param('id') holdingId: string,
  ) {
    return this.holdingsService.getHoldingById(userId, holdingId);
  }

  @Put('holdings/:id')
  updateHolding(
    @CurrentUser('id') userId: string,
    @Param('id') holdingId: string,
    @Body() dto: UpdateHoldingDto,
  ) {
    return this.holdingsService.updateHolding(userId, holdingId, dto);
  }

  @Delete('holdings/:id')
  deleteHolding(
    @CurrentUser('id') userId: string,
    @Param('id') holdingId: string,
  ) {
    return this.holdingsService.deleteHolding(userId, holdingId);
  }

  @Post('holdings/:id/transactions')
  addTransaction(
    @CurrentUser('id') userId: string,
    @Param('id') holdingId: string,
    @Body() dto: AddTransactionDto,
  ) {
    return this.holdingsService.addTransaction(userId, holdingId, dto);
  }

  @Get('holdings/:id/transactions')
  getTransactions(@Param('id') holdingId: string) {
    return this.holdingsService.getTransactions(holdingId);
  }
}