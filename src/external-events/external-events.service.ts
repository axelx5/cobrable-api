import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ExternalEvent,
  EventEnvironment,
} from './entities/external-event.entity';
import { CreateExternalEventDto } from './dto/create-external-event.dto';
import { UpdateExternalEventDto } from './dto/update-external-event.dto';

@Injectable()
export class ExternalEventsService {
  constructor(
    @InjectRepository(ExternalEvent)
    private readonly externalEventRepository: Repository<ExternalEvent>,
  ) {}

  async create(
    createExternalEventDto: CreateExternalEventDto,
  ): Promise<ExternalEvent> {
    const externalEvent = this.externalEventRepository.create({
      type: createExternalEventDto.type,
      mpId: createExternalEventDto.mp_id,
      payload: createExternalEventDto.payload,
      hookUrl: createExternalEventDto.hook_url,
      processed: createExternalEventDto.processed ?? false,
      environment: createExternalEventDto.environment ?? EventEnvironment.TEST,
    });
    return this.externalEventRepository.save(externalEvent);
  }

  async findAll(): Promise<ExternalEvent[]> {
    return this.externalEventRepository.find({ relations: ['webhook'] });
  }

  async findOne(id: string): Promise<ExternalEvent> {
    const externalEvent = await this.externalEventRepository.findOne({
      where: { id },
      relations: ['webhook'],
    });
    if (!externalEvent) {
      throw new NotFoundException(`External event with ID "${id}" not found`);
    }
    return externalEvent;
  }

  async update(
    id: string,
    updateExternalEventDto: UpdateExternalEventDto,
  ): Promise<ExternalEvent> {
    const externalEvent = await this.findOne(id);
    Object.assign(externalEvent, updateExternalEventDto);
    return this.externalEventRepository.save(externalEvent);
  }

  async remove(id: string): Promise<void> {
    const result = await this.externalEventRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`External event with ID "${id}" not found`);
    }
  }
}
