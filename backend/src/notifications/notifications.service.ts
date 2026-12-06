import { Injectable, Logger } from '@nestjs/common';
import type { Incidents } from '../entities/entities/Incidents';
import type { MonitorChecks } from '../entities/entities/MonitorChecks';
import type { Monitors } from '../entities/entities/Monitors';
import { NotificationChannelsService } from '../notification-channels/notification-channels.service';
import { NotificationLogsService } from '../notification-logs/notification-logs.service';
import { EmailService } from './email.service';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly notificationChannelsService: NotificationChannelsService,
    private readonly notificationLogsService: NotificationLogsService,
    private readonly emailService: EmailService,
  ) {}

  /**
   * Gửi thông báo qua các Email channel đang hoạt động khi Incident mới được tạo (OPEN).
   */
  async notifyIncidentDown(params: {
    incident: Incidents;
    monitor: Monitors;
    lastCheck?: MonitorChecks | null;
  }): Promise<void> {
    const { incident, monitor, lastCheck } = params;
    const { subject, html } = this.emailService.buildDownEmail({
      monitor,
      incident,
      lastCheck,
    });

    await this.dispatchEmailChannels({
      userId: monitor.userId,
      incidentId: incident.id,
      eventType: 'DOWN',
      subject,
      html,
    });
  }

  /**
   * Gửi thông báo qua các Email channel đang hoạt động khi Incident được resolve (RESOLVED).
   */
  async notifyIncidentResolved(params: {
    incident: Incidents;
    monitor: Monitors;
  }): Promise<void> {
    const { incident, monitor } = params;
    const { subject, html } = this.emailService.buildRecoveryEmail({
      monitor,
      incident,
    });

    await this.dispatchEmailChannels({
      userId: monitor.userId,
      incidentId: incident.id,
      eventType: 'RECOVERY',
      subject,
      html,
    });
  }

  private async dispatchEmailChannels(params: {
    userId: string;
    incidentId: string;
    eventType: 'DOWN' | 'RECOVERY';
    subject: string;
    html: string;
  }): Promise<void> {
    let channels;
    try {
      channels = await this.notificationChannelsService.findActiveEmailChannelsByUserId(
        params.userId,
      );
    } catch (error) {
      this.logger.error(
        `Không thể lấy danh sách Email channels của user ${params.userId}: ${this.extractErrorMessage(error)}`,
      );
      return;
    }

    if (!channels.length) {
      this.logger.debug(
        `User ${params.userId} không có Email channel nào đang hoạt động cho incident #${params.incidentId}.`,
      );
      return;
    }

    for (const channel of channels) {
      const recipient = channel.destination?.trim() ?? '';
      if (!recipient) {
        this.logger.warn(
          `Channel #${channel.id} của user ${params.userId} không có địa chỉ email destination, bỏ qua.`,
        );
        continue;
      }

      try {
        await this.emailService.sendEmail({
          to: recipient,
          subject: params.subject,
          html: params.html,
        });

        await this.safeCreateLog({
          incidentId: params.incidentId,
          channelId: channel.id,
          eventType: params.eventType,
          recipient,
          status: 'SENT',
          sentAt: new Date(),
        });
      } catch (error) {
        const errorMessage = this.extractErrorMessage(error);
        this.logger.error(
          `Gửi email ${params.eventType} thất bại tới ${recipient} (incident #${params.incidentId}, channel #${channel.id}): ${errorMessage}`,
        );

        await this.safeCreateLog({
          incidentId: params.incidentId,
          channelId: channel.id,
          eventType: params.eventType,
          recipient,
          status: 'FAILED',
          errorMessage,
        });
      }
    }
  }

  private async safeCreateLog(input: {
    incidentId: string;
    channelId: string;
    eventType: 'DOWN' | 'RECOVERY';
    recipient: string;
    status: 'SENT' | 'FAILED';
    errorMessage?: string | null;
    sentAt?: Date | null;
  }): Promise<void> {
    try {
      await this.notificationLogsService.createLog(input);
    } catch (logError) {
      this.logger.error(
        `Không thể lưu notification_logs cho incident #${input.incidentId}, channel #${input.channelId}: ${this.extractErrorMessage(logError)}`,
      );
    }
  }

  private extractErrorMessage(error: unknown): string {
    if (error instanceof Error && error.message) {
      return error.message;
    }
    return String(error);
  }
}
