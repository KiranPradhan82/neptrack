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
import { PortfolioService } from './portfolio.service';
import { CreatePortfolioDto, UpdatePortfolioDto } from './portfolio.dto';

@Controller('portfolios')
@UseGuards(JwtAuthGuard)
export class PortfolioController {
  constructor(private readonly portfolioService: PortfolioService) {}

  @Post()
  create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreatePortfolioDto,
  ) {
    return this.portfolioService.createPortfolio(userId, dto);
  }

  @Get()
  findAll(@CurrentUser('id') userId: string) {
    return this.portfolioService.getPortfolios(userId);
  }

  @Get(':id')
  findOne(
    @CurrentUser('id') userId: string,
    @Param('id') portfolioId: string,
  ) {
    return this.portfolioService.getPortfolioById(userId, portfolioId);
  }

  @Put(':id')
  update(
    @CurrentUser('id') userId: string,
    @Param('id') portfolioId: string,
    @Body() dto: UpdatePortfolioDto,
  ) {
    return this.portfolioService.updatePortfolio(userId, portfolioId, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser('id') userId: string,
    @Param('id') portfolioId: string,
  ) {
    return this.portfolioService.deletePortfolio(userId, portfolioId);
  }

  @Get(':id/analytics')
  analytics(
    @CurrentUser('id') userId: string,
    @Param('id') portfolioId: string,
  ) {
    return this.portfolioService.getPortfolioAnalytics(userId, portfolioId);
  }
}