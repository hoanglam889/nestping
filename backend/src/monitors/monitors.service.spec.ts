import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { MonitorsService } from './monitors.service';
import { Monitors } from '../entities/entities/Monitors';
import { MonitorChecks } from '../entities/entities/MonitorChecks';
import { Incidents } from '../entities/entities/Incidents';
import { NotificationsService } from '../notifications/notifications.service';

describe('MonitorsService - Incident Notification Integration', () => {
  let service: MonitorsService;
  let monitorRepo: { findOneBy: jest.Mock; save: jest.Mock };
  let monitorCheckRepo: { findOne: jest.Mock };
  let incidentRepo: { findOne: jest.Mock; create: jest.Mock; save: jest.Mock };
  let notificationsService: {
    notifyIncidentDown: jest.Mock;
    notifyIncidentResolved: jest.Mock;
  };

  beforeEach(async () => {
    monitorRepo = {
      findOneBy: jest.fn(),
      save: jest.fn(async (m) => m),
    };
    monitorCheckRepo = {
      findOne: jest.fn().mockResolvedValue({ httpStatusCode: 503, responseTimeMs: 300 }),
    };
    incidentRepo = {
      findOne: jest.fn(),
      create: jest.fn((data) => ({ id: '101', ...data })),
      save: jest.fn(async (inc) => inc),
    };
    notificationsService = {
      notifyIncidentDown: jest.fn().mockResolvedValue(undefined),
      notifyIncidentResolved: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MonitorsService,
        { provide: getRepositoryToken(Monitors), useValue: monitorRepo },
        { provide: getRepositoryToken(MonitorChecks), useValue: monitorCheckRepo },
        { provide: getRepositoryToken(Incidents), useValue: incidentRepo },
        { provide: NotificationsService, useValue: notificationsService },
      ],
    }).compile();

    service = module.get<MonitorsService>(MonitorsService);
  });

  it('gọi notifyIncidentDown đúng 1 lần khi fail liên tiếp lần thứ 3 và tạo Incident OPEN', async () => {
    monitorRepo.findOneBy.mockResolvedValue({
      id: '10',
      userId: '1',
      name: 'Web',
      url: 'https://example.com',
      status: 'UP',
      consecutiveFailures: 2,
      consecutiveSuccesses: 0,
      checkInterval: 60,
    });
    incidentRepo.findOne.mockResolvedValue(null);

    await service.updateStatusAfterCheck('10', 'FAILURE');

    expect(incidentRepo.save).toHaveBeenCalledTimes(1);
    expect(notificationsService.notifyIncidentDown).toHaveBeenCalledTimes(1);
  });

  it('không gửi thông báo trùng khi đã có Incident OPEN (lần fail thứ 4)', async () => {
    monitorRepo.findOneBy.mockResolvedValue({
      id: '10',
      userId: '1',
      name: 'Web',
      url: 'https://example.com',
      status: 'DOWN',
      consecutiveFailures: 3,
      consecutiveSuccesses: 0,
      checkInterval: 60,
    });
    incidentRepo.findOne.mockResolvedValue({ id: '101', status: 'OPEN' });

    await service.updateStatusAfterCheck('10', 'FAILURE');

    expect(incidentRepo.save).not.toHaveBeenCalled();
    expect(notificationsService.notifyIncidentDown).not.toHaveBeenCalled();
  });

  it('gọi notifyIncidentResolved khi success liên tiếp lần thứ 2 và resolve Incident', async () => {
    monitorRepo.findOneBy.mockResolvedValue({
      id: '10',
      userId: '1',
      name: 'Web',
      url: 'https://example.com',
      status: 'DOWN',
      consecutiveFailures: 0,
      consecutiveSuccesses: 1,
      checkInterval: 60,
    });
    incidentRepo.findOne.mockResolvedValue({
      id: '101',
      monitorId: '10',
      status: 'OPEN',
      startedAt: new Date(Date.now() - 120_000),
    });

    await service.updateStatusAfterCheck('10', 'SUCCESS');

    expect(incidentRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({ id: '101', status: 'RESOLVED' }),
    );
    expect(notificationsService.notifyIncidentResolved).toHaveBeenCalledTimes(1);
  });

  it('lỗi gửi notification không làm hỏng quá trình tạo Incident và cập nhật Monitor', async () => {
    monitorRepo.findOneBy.mockResolvedValue({
      id: '10',
      userId: '1',
      name: 'Web',
      url: 'https://example.com',
      status: 'UP',
      consecutiveFailures: 2,
      consecutiveSuccesses: 0,
      checkInterval: 60,
    });
    incidentRepo.findOne.mockResolvedValue(null);
    notificationsService.notifyIncidentDown.mockRejectedValue(new Error('SMTP crash'));

    const updatedMonitor = await service.updateStatusAfterCheck('10', 'FAILURE');

    expect(incidentRepo.save).toHaveBeenCalledTimes(1);
    expect(updatedMonitor?.status).toBe('DOWN');
  });
});
