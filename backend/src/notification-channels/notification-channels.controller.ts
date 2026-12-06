import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { NotificationChannelsService } from './notification-channels.service';
import { CreateNotificationChannelDto } from './dto/create-notification-channel.dto';
import { UpdateNotificationChannelDto } from './dto/update-notification-channel.dto';
import { UpdateEmailChannelDto } from './dto/update-email-channel.dto';
import { UpdateTelegramChannelDto } from './dto/update-telegram-channel.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/interfaces/jwt-payload.interface';

@Controller('notification-channels')
@UseGuards(JwtAuthGuard)
export class NotificationChannelsController {
  constructor(private readonly notificationChannelsService: NotificationChannelsService) {}

  @Post()
  create(@Body() createNotificationChannelDto: CreateNotificationChannelDto, @CurrentUser() user: AuthenticatedUser) {
    return this.notificationChannelsService.create(createNotificationChannelDto, user.userId);
  }

  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.notificationChannelsService.findAll(user.userId);
  }

  /**
   * Get all notification settings for the current user (channels + preferences)
   */
  @Get('settings')
  async getSettings(@CurrentUser() user: AuthenticatedUser) {
    // Find email and telegram channels (including inactive ones)
    const emailChannel = await this.notificationChannelsService.findByUserAndType(user.userId, 'EMAIL');
    const telegramChannel = await this.notificationChannelsService.findByUserAndType(user.userId, 'TELEGRAM');

    return {
      email: emailChannel ? {
        id: emailChannel.id,
        destination: emailChannel.destination,
        isActive: emailChannel.isActive,
      } : null,
      telegram: telegramChannel ? {
        id: telegramChannel.id,
        destination: telegramChannel.destination,
        isActive: telegramChannel.isActive,
      } : null,
    };
  }

  /**
   * Update email channel
   */
  @Patch('email')
  updateEmail(@Body() dto: UpdateEmailChannelDto, @CurrentUser() user: AuthenticatedUser) {
    return this.notificationChannelsService.updateEmailChannel(user.userId, dto);
  }

  /**
   * Create or update Telegram channel
   */
  @Patch('telegram')
  updateTelegram(@Body() dto: UpdateTelegramChannelDto, @CurrentUser() user: AuthenticatedUser) {
    return this.notificationChannelsService.updateTelegramChannel(user.userId, dto);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.notificationChannelsService.findOne(id, user.userId);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateNotificationChannelDto: UpdateNotificationChannelDto, @CurrentUser() user: AuthenticatedUser) {
    return this.notificationChannelsService.update(id, updateNotificationChannelDto, user.userId);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.notificationChannelsService.remove(id, user.userId);
  }
}
