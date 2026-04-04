import { Controller, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ExternalEventsService } from './external-events.service';
import { CreateExternalEventDto } from './dto/create-external-event.dto';
import { ExternalEvent } from './entities/external-event.entity';

@ApiTags('external-events')
@Controller('external-events')
export class ExternalEventsController {
  constructor(private readonly externalEventsService: ExternalEventsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new external event' })
  @ApiResponse({
    status: 201,
    description: 'External event created successfully',
    type: ExternalEvent,
  })
  create(
    @Body() createExternalEventDto: CreateExternalEventDto,
  ): Promise<ExternalEvent> {
    return this.externalEventsService.create(createExternalEventDto);
  }
}
