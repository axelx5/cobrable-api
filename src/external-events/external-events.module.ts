import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExternalEvent } from './entities/external-event.entity';
import { ExternalEventsService } from './external-events.service';
import { ExternalEventsController } from './external-events.controller';

@Module({
  imports: [TypeOrmModule.forFeature([ExternalEvent])],
  controllers: [ExternalEventsController],
  providers: [ExternalEventsService],
  exports: [ExternalEventsService],
})
export class ExternalEventsModule {}
