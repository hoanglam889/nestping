import { Module } from '@nestjs/common';
import { NotificationChannelsModule } from '../notification-channels/notification-channels.module';
import { NotificationLogsModule } from '../notification-logs/notification-logs.module';
import { EmailService } from './email.service';
import { NotificationsService } from './notifications.service';

@Module({
  imports: [NotificationChannelsModule, NotificationLogsModule],
  providers: [NotificationsService, EmailService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
