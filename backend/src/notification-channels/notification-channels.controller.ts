import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { NotificationChannelsService } from './notification-channels.service';
import { CreateNotificationChannelDto } from './dto/create-notification-channel.dto';
import { UpdateNotificationChannelDto } from './dto/update-notification-channel.dto';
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
