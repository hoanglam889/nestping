import { Module } from '@nestjs/common';
import { MonitorsService } from './monitors.service';
import { MonitorsController } from './monitors.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Monitors } from '../entities/entities/Monitors';
import { ConfigModule } from '@nestjs/config';
import { MonitorChecks } from '../entities/entities/MonitorChecks';

@Module({
  imports: [TypeOrmModule.forFeature([Monitors, MonitorChecks])],
  controllers: [MonitorsController],
  providers: [MonitorsService],
  exports: [MonitorsService],
})
export class MonitorsModule {}
