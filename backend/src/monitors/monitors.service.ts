import { Injectable, NotFoundException, BadRequestException  } from '@nestjs/common';
import { CreateMonitorDto } from './dto/create-monitor.dto';
import { UpdateMonitorDto } from './dto/update-monitor.dto';
import { Monitors } from '../entities/entities/Monitors';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MonitorChecks } from '../entities/entities/MonitorChecks';
import { Incidents } from '../entities/entities/Incidents';

@Injectable()
export class MonitorsService {
  constructor(
    @InjectRepository(Monitors)
    private readonly monitorRepo: Repository<Monitors>,
    //Thêm để lấy Monitor_checks dùng
    @InjectRepository(MonitorChecks)
    private readonly monitorCheckRepo: Repository<MonitorChecks>,

    @InjectRepository(Incidents)
    private readonly incidentRepo: Repository<Incidents>,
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
  async create(createMonitorDto: CreateMonitorDto) { 
    const newMonitor = this.monitorRepo.create(createMonitorDto);
     return await this.monitorRepo.save(newMonitor);
   }
//Hàm GET Monitor
  async findAll() {
    const monitors = await this.monitorRepo.find();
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

  async findOne(id: string) {
    const monitor = await this.monitorRepo.findOneBy({id});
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
  async update(id: string, updateMonitorDto: UpdateMonitorDto) {
    const exitstingMonitor = await this.monitorRepo.findOneBy({id});
    if(!exitstingMonitor) {
      throw new NotFoundException(`Không tìm thấy Monitor với ID: ${id}`); // Trả về HTTP 404
    }
    if(updateMonitorDto.userId) {
      throw new BadRequestException (`Không được phép thay đổi id của tài khoản người dùng`);
    }
    Object.assign(exitstingMonitor, updateMonitorDto);

    return await this.monitorRepo.save(exitstingMonitor);
  }

  async remove(id: string) {
  const monitor = await this.findOne(id);
  if (!monitor) {
    throw new NotFoundException(`Không tìm thấy Monitor với ID: ${id}`);
  }
  return await this.monitorRepo.remove(monitor);
}


async togglePause(id: string) {
  const monitor = await this.monitorRepo.findOneBy({ id });
  if (!monitor) {
    throw new NotFoundException(`Không tìm thấy Monitor với ID: ${id}`);
  }

  // Nếu đang PAUSED thì resume về UP, ngược lại thì PAUSE
  monitor.status = monitor.status === 'PAUSED' ? 'UP' : 'PAUSED';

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
      monitor.status = 'UP';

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
        updateAt: new Date();
        await this.incidentRepo.save(activeIncident);
        console.log(`[INCIDENT RESOLVED] Monitor ${monitor.name} đã hồi phục sau ${durationSeconds}s!`);
    }
 }
 } else {
      const newFailures = (Number(monitor.consecutiveFailures) || 0) + 1;
      monitor.consecutiveFailures = newFailures;
      monitor.consecutiveSuccesses = 0;
      monitor.status = 'DOWN';

       // ─── TẠO INCIDENT KHI FAIL LIÊN TIẾP >= 3 LẦN ──────────────
      if (newFailures >= 3) {
        // Kiểm tra xem đã có incident nào đang OPEN chưa (tránh tạo trùng)
        const existingIncident = await this.incidentRepo.findOne({
          where: { monitorId: monitor.id, status: 'OPEN' },
        });

        if (!existingIncident) {
          const now = new Date();
          const newIncident = this.incidentRepo.create({
            monitorId: monitor.id,
            title: `Downtime detected for ${monitor.name}`,
            cause: 'Consecutive check failures (>= 3 times)',
            status: 'OPEN',
            startedAt: now,
            detectedAt: now,
            createdAt: now,
          });
        await this.incidentRepo.save(newIncident);
      }
    }
  }
    monitor.lastCheckedAt = new Date();
    monitor.nextCheckAt = new Date(
      Date.now() + (monitor.checkInterval ?? 60) * 1000
    );

    return await this.monitorRepo.save(monitor);
}
}
