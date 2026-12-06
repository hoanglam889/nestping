import { Module } from '@nestjs/common';
import { MonitorsService } from './monitors.service';
import { MonitorsController } from './monitors.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Monitors } from '../entities/entities/Monitors';
import { MonitorChecks } from '../entities/entities/MonitorChecks';
import { Incidents } from '../entities/entities/Incidents';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Monitors, MonitorChecks, Incidents]),
    NotificationsModule,
  ],
  controllers: [MonitorsController],
  providers: [MonitorsService],
  exports: [MonitorsService],
})
export class MonitorsModule {}
