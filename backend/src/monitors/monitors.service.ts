import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { CreateMonitorDto } from './dto/create-monitor.dto';
import { UpdateMonitorDto } from './dto/update-monitor.dto';
import { Monitors } from '../entities/entities/Monitors';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MonitorChecks } from '../entities/entities/MonitorChecks';
import { Incidents } from '../entities/entities/Incidents';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class MonitorsService {
  private readonly logger = new Logger(MonitorsService.name);

  constructor(
    @InjectRepository(Monitors)
    private readonly monitorRepo: Repository<Monitors>,
    //Thêm để lấy Monitor_checks dùng
    @InjectRepository(MonitorChecks)
    private readonly monitorCheckRepo: Repository<MonitorChecks>,

    @InjectRepository(Incidents)
    private readonly incidentRepo: Repository<Incidents>,

    private readonly notificationsService: NotificationsService,
  ) {} 

  //Hàm kẹp thêm Uptime và Response(lấy từ monitor_check mới nhất)
    private async getMonitorStats(monitorId: string) {
    // 1. Lấy lần check gần đây nhất để lấy responseTime
    const latestCheck = await this.monitorCheckRepo.findOne({
      where: { monitorId },
      order: { checkedAt: 'DESC' },
    });

    // 2. Đếm tổng số lần check và số lần SUCCESS
    const totalChecks = await this.monitorCheckRepo.count({ where: { monitorId } });
    const successChecks = await this.monitorCheckRepo.count({
      where: { monitorId, status: 'SUCCESS' },
    });

    // Nếu chưa check lần nào thì mặc định 100%, ngược lại tính theo công thức lấy số lần thành công trên tổng số lần check nhân cho %
    const uptime = totalChecks > 0 
      ? Number(((successChecks / totalChecks) * 100).toFixed(2)) 
      : 100;

    return {
      responseTime: latestCheck?.responseTimeMs || 0,
      uptime,
    };
  }

//Hàm thêm mới Monitor
  async create(createMonitorDto: CreateMonitorDto, userId: string) {
    const now = new Date();
    const newMonitor = this.monitorRepo.create({
      ...createMonitorDto,
      userId,
      createdAt: now,
      updatedAt: now,
    });
    return await this.monitorRepo.save(newMonitor);
  }
//Hàm GET Monitor
  async findAll(userId: string) {
    const monitors = await this.monitorRepo.find({ where: { userId } });
// Map qua từng monitor để gắn thêm uptime và responseTime
    const result = await Promise.all(monitors.map(async (monitor) => {
        //Gọi hàm lấy Uptime và Response từ monitor_checks
        const stats = await this.getMonitorStats(monitor.id);
        return {
          ...monitor,
          ...stats, // Gắn responseTime và uptime vào object
        };
      }))
    return result;
  }

  async findOne(id: string, userId: string) {
    const monitor = await this.monitorRepo.findOneBy({ id, userId });
    if (!monitor) {
      throw new NotFoundException(`Không tìm thấy Monitor với ID: ${id}`);
    }
    const stats = await this.getMonitorStats(monitor.id);
    return {
      ...monitor,
      ...stats,
    };
  }

//Hàm PATCH cho monitor
  async update(id: string, updateMonitorDto: UpdateMonitorDto, userId: string) {
    const exitstingMonitor = await this.monitorRepo.findOneBy({ id, userId });
    if(!exitstingMonitor) {
      throw new NotFoundException(`Không tìm thấy Monitor với ID: ${id}`); // Trả về HTTP 404
    }
    if(updateMonitorDto.userId) {
      throw new BadRequestException (`Không được phép thay đổi id của tài khoản người dùng`);
    }
    Object.assign(exitstingMonitor, updateMonitorDto);
    exitstingMonitor.updatedAt = new Date();

    return await this.monitorRepo.save(exitstingMonitor);
  }

  async remove(id: string, userId: string) {
  const monitor = await this.findOne(id, userId);
  if (!monitor) {
    throw new NotFoundException(`Không tìm thấy Monitor với ID: ${id}`);
  }
  return await this.monitorRepo.remove(monitor);
}


async togglePause(id: string, userId: string) {
  const monitor = await this.monitorRepo.findOneBy({ id, userId });
  if (!monitor) {
    throw new NotFoundException(`Không tìm thấy Monitor với ID: ${id}`);
  }

  // Nếu đang PAUSED thì resume về UP, ngược lại thì PAUSE
  monitor.status = monitor.status === 'PAUSED' ? 'UP' : 'PAUSED';
  monitor.updatedAt = new Date();

  return await this.monitorRepo.save(monitor);
}


//Hàm update thông tin sau khi tạo bản ghi 
async updateStatusAfterCheck(id: string, status: 'SUCCESS' | 'FAILURE' ) {
  const monitor = await this.monitorRepo.findOneBy({id});
  if (!monitor) return null;

  //
  if(status === 'SUCCESS') {
    //ép monitor.consecutiveSuccesses về int rồi + 1
      monitor.consecutiveSuccesses = (Number(monitor.consecutiveSuccesses) || 0) + 1;
      //thành công rồi thì ngắt chuỗi thất bại
      monitor.consecutiveFailures = 0;
      // Chỉ chuyển từ DOWN về UP khi thành công liên tiếp >= 2 lần (đồng bộ với lúc RESOLVED Incident)
      if (monitor.status !== 'DOWN' || monitor.consecutiveSuccesses >= 2) {
        monitor.status = 'UP';
      }

      if(monitor.consecutiveSuccesses >= 2) {
      //tìm lại Incident lỗi coi có thằng nào đang lỗi không
      const activeIncident = await this.incidentRepo.findOne({
        where: { monitorId: monitor.id, status: 'OPEN' },
      });

      if (activeIncident) {
        const resolvedAt = new Date();
        const durationSeconds = Math.round(
          //thời gian lỗi là lấy từ hiện hành trừ đi lúc bắt đầu xác nhận bị lỗi
          (resolvedAt.getTime() - new Date(activeIncident.startedAt).getTime()) / 1000
        );

        //Gỡ lỗi cho Incident
        activeIncident.status = 'RESOLVED';
        activeIncident.resolvedAt = resolvedAt;
        activeIncident.durationSeconds = durationSeconds;
        activeIncident.updatedAt = resolvedAt;
        const resolvedIncident = await this.incidentRepo.save(activeIncident);
        console.log(`[INCIDENT RESOLVED] Monitor ${monitor.name} đã hồi phục sau ${durationSeconds}s!`);

        try {
          await this.notificationsService.notifyIncidentResolved({
            incident: resolvedIncident,
            monitor,
          });
        } catch (notifyErr) {
          this.logger.error(
            `Lỗi không mong muốn khi gửi thông báo RECOVERY cho incident #${resolvedIncident.id}: ${notifyErr instanceof Error ? notifyErr.message : String(notifyErr)}`,
          );
        }
    }
 }
 } else {
      const newFailures = (Number(monitor.consecutiveFailures) || 0) + 1;
      monitor.consecutiveFailures = newFailures;
      monitor.consecutiveSuccesses = 0;

       // ─── CHUYỂN DOWN & TẠO INCIDENT KHI FAIL LIÊN TIẾP >= 3 LẦN ──────────────
      if (newFailures >= 3) {
        monitor.status = 'DOWN';
        // Kiểm tra xem đã có incident nào đang OPEN chưa (tránh tạo trùng)
        const existingIncident = await this.incidentRepo.findOne({
          where: { monitorId: monitor.id, status: 'OPEN' },
        });

        //tìm monitor_check mới nhất để gắn mã lỗi cho incident
        const lastMonitorCheck = await this.monitorCheckRepo.findOne({
          where: {monitorId: monitor.id},
          order: {
            checkedAt: 'DESC',
          },
        })

        if (!existingIncident) {
          const now = new Date();
          const errorInfo = this.classifyIncidentError(lastMonitorCheck);
          const newIncident = this.incidentRepo.create({
            monitorId: monitor.id,
            title: `Downtime detected for ${monitor.name}`,
            cause: `${errorInfo.group}: ${errorInfo.cause}`,
            status: 'OPEN',
            startedAt: now,
            detectedAt: now,
            createdAt: now,
          });
          const savedIncident = await this.incidentRepo.save(newIncident);

          try {
            await this.notificationsService.notifyIncidentDown({
              incident: savedIncident,
              monitor,
              lastCheck: lastMonitorCheck,
            });
          } catch (notifyErr) {
            this.logger.error(
              `Lỗi không mong muốn khi gửi thông báo DOWN cho incident #${savedIncident.id}: ${notifyErr instanceof Error ? notifyErr.message : String(notifyErr)}`,
            );
          }
        }
  }
        //
  }
    const now = new Date();
    monitor.lastCheckedAt = now;
    monitor.nextCheckAt = new Date(
      now.getTime() + (monitor.checkInterval ?? 60) * 1000
    );
    monitor.updatedAt = now;

    return await this.monitorRepo.save(monitor);
}

  /**
   * Phân loại mã lỗi từ lần kiểm tra gần nhất theo nhóm để gán nguyên nhân cho Incident.
   */
  private classifyIncidentError(check: MonitorChecks | null): {
    group: string;
    cause: string;
  } {
    const code = check?.httpStatusCode ?? check?.errorType;
    if (code == null) {
      return {
        group: 'UNKNOWN_ERROR',
        cause: 'Consecutive check failures (>= 3 times)',
      };
    }

    const key = String(code).toUpperCase();

    switch (key) {
      case '400':
      case '404':
        return { group: 'CLIENT_ERROR', cause: `HTTP ${key}` };

      case '401':
      case '403':
        return {
          group: 'AUTH_ERROR',
          cause: `HTTP ${key} (Chưa hỗ trợ - Cần cấu hình Authentication)`,
        };

      case '429':
        return { group: 'RATE_LIMIT', cause: 'HTTP 429 Too Many Requests' };

      case '500':
      case '501':
      case '502':
      case '503':
      case '504':
        return { group: 'SERVER_ERROR', cause: `HTTP ${key}` };

      case '408':
      case 'ETIMEDOUT':
      case 'ECONNABORTED':
        return {
          group: 'TIMEOUT',
          cause: key === '408' ? 'HTTP 408 Request Timeout' : key,
        };

      case 'ECONNREFUSED':
      case 'ECONNRESET':
      case 'ENOTFOUND':
      case 'EAI_AGAIN':
        return { group: 'NETWORK_ERROR', cause: key };

      case 'CERT_HAS_EXPIRED':
      case 'DEPTH_ZERO_SELF_SIGNED_CERT':
      case 'UNABLE_TO_VERIFY_LEAF_SIGNATURE':
      case 'ERR_TLS_CERT_ALTNAME_INVALID':
        return { group: 'SSL_ERROR', cause: key };

      default:
        return { group: 'UNKNOWN_ERROR', cause: String(code) };
    }
  }
}
