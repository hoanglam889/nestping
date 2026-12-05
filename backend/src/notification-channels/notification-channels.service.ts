import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationChannels } from '../entities/entities/NotificationChannels';
import { CreateNotificationChannelDto } from './dto/create-notification-channel.dto';
import { UpdateNotificationChannelDto } from './dto/update-notification-channel.dto';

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
}
