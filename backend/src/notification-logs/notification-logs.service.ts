import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationLogs } from '../entities/entities/NotificationLogs';
import { CreateNotificationLogDto } from './dto/create-notification-log.dto';
import { UpdateNotificationLogDto } from './dto/update-notification-log.dto';

export interface CreateNotificationLogInput {
  incidentId: string;
  channelId: string;
  eventType: 'DOWN' | 'RECOVERY';
  recipient: string;
  status: 'SENT' | 'FAILED';
  errorMessage?: string | null;
  sentAt?: Date | null;
}

@Injectable()
export class NotificationLogsService {
  constructor(
    @InjectRepository(NotificationLogs)
    private readonly logRepo: Repository<NotificationLogs>,
  ) {}

  /**
   * Ghi nhận một bản ghi notification_logs sau khi thực hiện gửi thông báo.
   */
  async createLog(input: CreateNotificationLogInput): Promise<NotificationLogs> {
    const now = new Date();
    const log = this.logRepo.create({
      incidentId: input.incidentId,
      channelId: input.channelId,
      eventType: input.eventType,
      recipient: input.recipient,
      status: input.status,
      attempts: 1,
      sentAt: input.status === 'SENT' ? (input.sentAt ?? now) : null,
      errorMessage: input.errorMessage ?? null,
      createdAt: now,
      updatedAt: now,
    });

    return await this.logRepo.save(log);
  }

  create(_createNotificationLogDto: CreateNotificationLogDto) {
    return 'This action adds a new notificationLog';
  }

  findAll() {
    return `This action returns all notificationLogs`;
  }

  findOne(id: number) {
    return `This action returns a #${id} notificationLog`;
  }

  update(id: number, _updateNotificationLogDto: UpdateNotificationLogDto) {
    return `This action updates a #${id} notificationLog`;
  }

  remove(id: number) {
    return `This action removes a #${id} notificationLog`;
  }
}
