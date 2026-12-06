import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationChannels } from '../entities/entities/NotificationChannels';
import { CreateNotificationChannelDto } from './dto/create-notification-channel.dto';
import { UpdateNotificationChannelDto } from './dto/update-notification-channel.dto';
import { UpdateEmailChannelDto } from './dto/update-email-channel.dto';
import { UpdateTelegramChannelDto } from './dto/update-telegram-channel.dto';

@Injectable()
export class NotificationChannelsService {
  constructor(
    @InjectRepository(NotificationChannels)
    private readonly channelRepo: Repository<NotificationChannels>,
  ) {}

  async create(createNotificationChannelDto: CreateNotificationChannelDto, userId: string) {
    const now = new Date();
    const newChannel = this.channelRepo.create({
      ...createNotificationChannelDto,
      userId,
      isActive: createNotificationChannelDto.isActive ?? true,
      createdAt: now,
      updatedAt: now,
    });
    return await this.channelRepo.save(newChannel);
  }

  async findAll(userId: string) {
    return await this.channelRepo.find({
      where: { userId, isActive: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string, userId: string) {
    const channel = await this.channelRepo.findOneBy({ id, userId, isActive: true });
    if (!channel) {
      throw new NotFoundException(`Không tìm thấy Notification Channel với ID: ${id}`);
    }
    return channel;
  }

  async update(id: string, updateNotificationChannelDto: UpdateNotificationChannelDto, userId: string) {
    const existingChannel = await this.channelRepo.findOneBy({ id, userId });
    if (!existingChannel) {
      throw new NotFoundException(`Không tìm thấy Notification Channel với ID: ${id}`);
    }

    Object.assign(existingChannel, updateNotificationChannelDto);
    existingChannel.updatedAt = new Date();

    return await this.channelRepo.save(existingChannel);
  }

  async remove(id: string, userId: string) {
    const channel = await this.channelRepo.findOneBy({ id, userId });
    if (!channel) {
      throw new NotFoundException(`Không tìm thấy Notification Channel với ID: ${id}`);
    }

    // Soft delete - set isActive to false
    channel.isActive = false;
    channel.updatedAt = new Date();

    return await this.channelRepo.save(channel);
  }

  /**
   * Lấy danh sách Email channels đang hoạt động của user.
   */
  async findActiveEmailChannelsByUserId(userId: string): Promise<NotificationChannels[]> {
    return await this.channelRepo.find({
      where: { userId, type: 'EMAIL', isActive: true },
      order: { createdAt: 'ASC' },
    });
  }

  /**
   * Find a channel by user and type (regardless of isActive status).
   * Used to check for existing channels before creating/updating.
   */
  async findByUserAndType(userId: string, type: 'EMAIL' | 'TELEGRAM'): Promise<NotificationChannels | null> {
    return await this.channelRepo.findOne({
      where: { userId, type },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Update the email channel for a user.
   * If no EMAIL channel exists, creates a new one.
   * If one exists, updates its destination and isActive.
   */
  async updateEmailChannel(userId: string, dto: UpdateEmailChannelDto): Promise<NotificationChannels> {
    let channel = await this.findByUserAndType(userId, 'EMAIL');
    const now = new Date();

    if (channel) {
      // Update existing channel
      if (dto.destination !== undefined) {
        channel.destination = dto.destination;
      }
      if (dto.isActive !== undefined) {
        channel.isActive = dto.isActive;
      }
      channel.updatedAt = now;
    } else {
      // Create new channel if none exists
      channel = this.channelRepo.create({
        userId,
        name: 'Primary Email',
        type: 'EMAIL',
        destination: dto.destination || '',
        config: null,
        isActive: dto.isActive ?? true,
        createdAt: now,
        updatedAt: now,
      });
    }

    return await this.channelRepo.save(channel);
  }

  /**
   * Create or update the Telegram channel for a user.
   * If no TELEGRAM channel exists, creates a new one.
   * If one exists, updates its destination and isActive.
   */
  async updateTelegramChannel(userId: string, dto: UpdateTelegramChannelDto): Promise<NotificationChannels> {
    let channel = await this.findByUserAndType(userId, 'TELEGRAM');
    const now = new Date();

    if (channel) {
      // Update existing channel
      if (dto.destination !== undefined) {
        channel.destination = dto.destination;
      }
      if (dto.isActive !== undefined) {
        channel.isActive = dto.isActive;
      }
      channel.updatedAt = now;
    } else {
      // Create new channel if none exists
      channel = this.channelRepo.create({
        userId,
        name: 'Telegram Alerts',
        type: 'TELEGRAM',
        destination: dto.destination || '',
        config: null,
        isActive: dto.isActive ?? true,
        createdAt: now,
        updatedAt: now,
      });
    }

    return await this.channelRepo.save(channel);
  }
}
