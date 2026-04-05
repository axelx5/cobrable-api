import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Webhook } from '../webhook/entities/webhook.entity';
import { ExternalEventsModule } from '../external-events/external-events.module';
import { WebhookReceiverService } from './webhook-receiver.service';
import { WebhookReceiverController } from './webhook-receiver.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Webhook]), ExternalEventsModule],
  controllers: [WebhookReceiverController],
  providers: [WebhookReceiverService],
  exports: [WebhookReceiverService],
})
export class WebhookReceiverModule {}
