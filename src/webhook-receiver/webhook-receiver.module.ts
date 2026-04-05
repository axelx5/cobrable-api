import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Webhook } from '../webhook/entities/webhook.entity';
import { ExternalEventsModule } from '../external-events/external-events.module';
import { WebhookReceiverService } from './webhook-receiver.service';
import { WebhookReceiverController } from './webhook-receiver.controller';
import { WebhookSignatureVerifierService } from './webhook-signature-verifier.service';
import { WebhookSignatureMiddleware } from './middleware/webhook-signature.middleware';

@Module({
  imports: [TypeOrmModule.forFeature([Webhook]), ExternalEventsModule],
  controllers: [WebhookReceiverController],
  providers: [WebhookReceiverService, WebhookSignatureVerifierService],
  exports: [WebhookReceiverService, WebhookSignatureVerifierService],
})
export class WebhookReceiverModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(WebhookSignatureMiddleware)
      .forRoutes('webhooks/incoming/:hookUrl');
  }
}
