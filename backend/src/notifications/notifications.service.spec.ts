import { Test, TestingModule } from '@nestjs/testing';
import { NotificationsService } from './notifications.service';
import { EmailService } from './email.service';
import { NotificationChannelsService } from '../notification-channels/notification-channels.service';
import { NotificationLogsService } from '../notification-logs/notification-logs.service';
import type { Incidents } from '../entities/entities/Incidents';
import type { MonitorChecks } from '../entities/entities/MonitorChecks';
import type { Monitors } from '../entities/entities/Monitors';
import type { NotificationChannels } from '../entities/entities/NotificationChannels';

describe('NotificationsService', () => {
  let service: NotificationsService;
  let channelsService: { findActiveEmailChannelsByUserId: jest.Mock };
  let logsService: { createLog: jest.Mock };
  let emailService: {
    sendEmail: jest.Mock;
    buildDownEmail: jest.Mock;
    buildRecoveryEmail: jest.Mock;
  };

  const monitor = {
    id: '10',
    userId: '1',
    name: 'NestPing API',
    url: 'https://api.nestping.io/health',
  } as Monitors;

  const incident = {
    id: '99',
    monitorId: '10',
    title: 'Downtime detected for NestPing API',
    cause: 'SERVER_ERROR: HTTP 503',
    status: 'OPEN',
    startedAt: new Date('2026-12-06T07:00:00Z'),
    detectedAt: new Date('2026-12-06T07:00:00Z'),
    resolvedAt: new Date('2026-12-06T07:05:00Z'),
    durationSeconds: 300,
  } as Incidents;

  const lastCheck = {
    httpStatusCode: 503,
    responseTimeMs: 420,
  } as MonitorChecks;

  beforeEach(async () => {
    channelsService = {
      findActiveEmailChannelsByUserId: jest.fn(),
    };
    logsService = {
      createLog: jest.fn().mockResolvedValue({ id: '1' }),
    };
    emailService = {
      sendEmail: jest.fn().mockResolvedValue({ messageId: 'msg-1', accepted: ['a@test.com'] }),
      buildDownEmail: jest.fn().mockReturnValue({
        subject: '[NestPing] Website Down - NestPing API',
        html: '<p>DOWN</p>',
      }),
      buildRecoveryEmail: jest.fn().mockReturnValue({
        subject: '[NestPing] Website Recovered - NestPing API',
        html: '<p>RECOVERY</p>',
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: NotificationChannelsService, useValue: channelsService },
        { provide: NotificationLogsService, useValue: logsService },
        { provide: EmailService, useValue: emailService },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
  });

  it('gửi email DOWN thành công và ghi log SENT', async () => {
    channelsService.findActiveEmailChannelsByUserId.mockResolvedValue([
      { id: '5', destination: 'alert@nestping.io', type: 'EMAIL', isActive: true } as NotificationChannels,
    ]);

    await service.notifyIncidentDown({ incident, monitor, lastCheck });

    expect(emailService.buildDownEmail).toHaveBeenCalledWith({ monitor, incident, lastCheck });
    expect(emailService.sendEmail).toHaveBeenCalledWith({
      to: 'alert@nestping.io',
      subject: '[NestPing] Website Down - NestPing API',
      html: '<p>DOWN</p>',
    });
    expect(logsService.createLog).toHaveBeenCalledWith(
      expect.objectContaining({
        incidentId: '99',
        channelId: '5',
        eventType: 'DOWN',
        recipient: 'alert@nestping.io',
        status: 'SENT',
      }),
    );
  });

  it('gửi email RECOVERY thành công và ghi log SENT', async () => {
    channelsService.findActiveEmailChannelsByUserId.mockResolvedValue([
      { id: '5', destination: 'alert@nestping.io', type: 'EMAIL', isActive: true } as NotificationChannels,
    ]);

    await service.notifyIncidentResolved({ incident, monitor });

    expect(emailService.buildRecoveryEmail).toHaveBeenCalledWith({ monitor, incident });
    expect(emailService.sendEmail).toHaveBeenCalledWith({
      to: 'alert@nestping.io',
      subject: '[NestPing] Website Recovered - NestPing API',
      html: '<p>RECOVERY</p>',
    });
    expect(logsService.createLog).toHaveBeenCalledWith(
      expect.objectContaining({
        incidentId: '99',
        channelId: '5',
        eventType: 'RECOVERY',
        recipient: 'alert@nestping.io',
        status: 'SENT',
      }),
    );
  });

  it('khi user không có Email channel active thì không gửi email và không ghi log', async () => {
    channelsService.findActiveEmailChannelsByUserId.mockResolvedValue([]);

    await service.notifyIncidentDown({ incident, monitor, lastCheck });

    expect(emailService.sendEmail).not.toHaveBeenCalled();
    expect(logsService.createLog).not.toHaveBeenCalled();
  });

  it('khi SMTP lỗi ở channel đầu thì vẫn ghi log FAILED và tiếp tục gửi channel sau', async () => {
    channelsService.findActiveEmailChannelsByUserId.mockResolvedValue([
      { id: '5', destination: 'bad@nestping.io', type: 'EMAIL', isActive: true } as NotificationChannels,
      { id: '6', destination: 'good@nestping.io', type: 'EMAIL', isActive: true } as NotificationChannels,
    ]);

    emailService.sendEmail
      .mockRejectedValueOnce(new Error('Invalid login: 535-5.7.8'))
      .mockResolvedValueOnce({ messageId: 'msg-2', accepted: ['good@nestping.io'] });

    await expect(
      service.notifyIncidentDown({ incident, monitor, lastCheck }),
    ).resolves.toBeUndefined();

    expect(logsService.createLog).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        channelId: '5',
        recipient: 'bad@nestping.io',
        status: 'FAILED',
        errorMessage: 'Invalid login: 535-5.7.8',
      }),
    );
    expect(logsService.createLog).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        channelId: '6',
        recipient: 'good@nestping.io',
        status: 'SENT',
      }),
    );
  });
});
