import apiClient from './apiClient';

export interface NotificationChannel {
  id: string;
  name: string;
  type: 'EMAIL' | 'TELEGRAM';
  destination: string;
  config?: object | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateNotificationChannelDto {
  name: string;
  type: 'EMAIL' | 'TELEGRAM';
  destination: string;
  config?: object | null;
  isActive?: boolean;
}

export interface UpdateNotificationChannelDto {
  name?: string;
  type?: 'EMAIL' | 'TELEGRAM';
  destination?: string;
  config?: object | null;
  isActive?: boolean;
}

export interface NotificationSettings {
  email: {
    id: string;
    destination: string;
    isActive: boolean;
  } | null;
  telegram: {
    id: string;
    destination: string;
    isActive: boolean;
  } | null;
}

export const notificationService = {
  async findAll() {
    const response = await apiClient.get('/notification-channels');
    return response.data;
  },

  async findOne(id: string) {
    const response = await apiClient.get(`/notification-channels/${id}`);
    return response.data;
  },

  async create(dto: CreateNotificationChannelDto) {
    const response = await apiClient.post('/notification-channels', dto);
    return response.data;
  },

  async update(id: string, dto: UpdateNotificationChannelDto) {
    const response = await apiClient.patch(`/notification-channels/${id}`, dto);
    return response.data;
  },

  async remove(id: string) {
    const response = await apiClient.delete(`/notification-channels/${id}`);
    return response.data;
  },

  /**
   * Get all notification settings for the current user
   */
  async getSettings(): Promise<NotificationSettings> {
    const response = await apiClient.get('/notification-channels/settings');
    return response.data;
  },

  /**
   * Update email channel
   */
  async updateEmail(dto: { destination?: string; isActive?: boolean }) {
    const response = await apiClient.patch('/notification-channels/email', dto);
    return response.data;
  },

  /**
   * Create or update Telegram channel
   */
  async updateTelegram(dto: { destination?: string; isActive?: boolean }) {
    const response = await apiClient.patch('/notification-channels/telegram', dto);
    return response.data;
  },
};
