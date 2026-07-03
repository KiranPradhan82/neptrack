import {
  Controller,
  Get,
  Param,
  UseGuards,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ExportService } from './export.service';

@Controller('portfolios')
@UseGuards(JwtAuthGuard)
export class ExportController {
  constructor(private readonly exportService: ExportService) {}

  @Get(':id/export/csv')
  async exportCSV(
    @CurrentUser('id') userId: string,
    @Param('id') portfolioId: string,
    @Res() res: Response,
  ) {
    const csv = await this.exportService.exportPortfolioCSV(
      userId,
      portfolioId,
    );

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=portfolio-${portfolioId}.csv`,
    );
    res.send(csv);
  }

  @Get(':id/export/pdf')
  async exportPDF(
    @CurrentUser('id') userId: string,
    @Param('id') portfolioId: string,
    @Res() res: Response,
  ) {
    const buffer = await this.exportService.exportPortfolioPDF(
      userId,
      portfolioId,
    );

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=portfolio-${portfolioId}.pdf`,
    );
    res.send(buffer);
  }
}