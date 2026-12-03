import { Injectable } from '@nestjs/common';
import { CreateIncidentDto } from './dto/create-incident.dto';
import { UpdateIncidentDto } from './dto/update-incident.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Monitors } from '../entities/entities/Monitors';
import { MonitorChecks } from '../entities/entities/MonitorChecks';
import { Repository } from 'typeorm';
import { Incidents } from '../entities/entities/Incidents';

@Injectable()
export class IncidentsService {

  constructor(
        @InjectRepository(MonitorChecks)
        private readonly monitor_checkRepo: Repository<MonitorChecks>,
  
        @InjectRepository(Monitors)
        private readonly monitorRepo: Repository<Monitors>,
  
        @InjectRepository( Incidents)
        private readonly incidentRepo: Repository<Incidents>,
      ) {}  

    async create(data: {
    monitorId: string;
    title: string;
    cause: string;
    status: 'OPEN';
    startedAt: Date;
    detectedAt: Date;
    createdAt: Date;
  }) {
    const newIncident = this.incidentRepo.create(data);

    return await this.incidentRepo.save(newIncident);
  }

  findAll() {
    return this.incidentRepo.find({
      order: { startedAt: 'DESC' },
      relations: ['monitor'],
    });
  }

  findOne(id: string) {
    return this.incidentRepo.findOne({
      where: { id },
      relations: ['monitor'],
    });
  }

  update(id: number, updateIncidentDto: UpdateIncidentDto) {
    return `This action updates a #${id} incident`;
  }

  remove(id: number) {
    return `This action removes a #${id} incident`;
  }
}
