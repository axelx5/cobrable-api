import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { WebhookModule } from './webhook/webhook.module';
import { Webhook } from './webhook/entities/webhook.entity';
import { ExternalEventsModule } from './external-events/external-events.module';
import { ExternalEvent } from './external-events/entities/external-event.entity';
import { PaymentsModule } from './payments/payments.module';
import { Payment } from './payments/entities/payment.entity';
import { SubscriptionsModule } from './subscriptions/subscriptions.module';
import { Subscription } from './subscriptions/entities/subscription.entity';
import { WorkspacesModule } from './workspaces/workspaces.module';
import { Workspace } from './workspaces/entities/workspace.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      entities: [Webhook, ExternalEvent, Payment, Subscription, Workspace],
      synchronize: true,
    }),
    WebhookModule,
    ExternalEventsModule,
    PaymentsModule,
    SubscriptionsModule,
    WorkspacesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
