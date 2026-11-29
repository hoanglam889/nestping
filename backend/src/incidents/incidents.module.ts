import { Module } from '@nestjs/common';
import { IncidentsService } from './incidents.service';
import { IncidentsController } from './incidents.controller';
import { Monitors } from '../entities/entities/Monitors';
import { MonitorChecks } from '../entities/entities/MonitorChecks';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Incidents } from '../entities/entities/Incidents';
@Module({
  imports: [TypeOrmModule.forFeature([MonitorChecks, Monitors, Incidents])],
  controllers: [IncidentsController],
  providers: [IncidentsService],
})
export class IncidentsModule {}
