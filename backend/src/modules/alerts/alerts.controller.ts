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
import { AlertsService } from './alerts.service';
import { CreateAlertDto, UpdateAlertDto } from './alerts.dto';

@Controller('alerts')
@UseGuards(JwtAuthGuard)
export class AlertsController {
  constructor(private readonly alertsService: AlertsService) {}

  @Post()
  create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateAlertDto,
  ) {
    return this.alertsService.createAlert(userId, dto);
  }

  @Get()
  findAll(@CurrentUser('id') userId: string) {
    return this.alertsService.getAlerts(userId);
  }

  @Get('history')
  getHistory(@CurrentUser('id') userId: string) {
    return this.alertsService.getAlertHistory(userId);
  }

  @Get(':id')
  findOne(
    @CurrentUser('id') userId: string,
    @Param('id') alertId: string,
  ) {
    return this.alertsService.getAlertById(userId, alertId);
  }

  @Put(':id')
  update(
    @CurrentUser('id') userId: string,
    @Param('id') alertId: string,
    @Body() dto: UpdateAlertDto,
  ) {
    return this.alertsService.updateAlert(userId, alertId, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser('id') userId: string,
    @Param('id') alertId: string,
  ) {
    return this.alertsService.deleteAlert(userId, alertId);
  }
}