import { Controller, Post, Delete, Body, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post('fcm-token')
  registerFcmToken(
    @CurrentUser('id') userId: string,
    @Body() dto: { token: string; platform: 'ios' | 'android' },
  ) {
    return this.notificationsService.registerFcmToken(userId, dto);
  }

  @Delete('fcm-token')
  removeFcmToken(
    @CurrentUser('id') userId: string,
    @Body() dto: { token: string },
  ) {
    return this.notificationsService.removeFcmToken(userId, dto.token);
  }
}