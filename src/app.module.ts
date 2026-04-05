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
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { MembershipsModule } from './memberships/memberships.module';
import { InvitationsModule } from './invitations/invitations.module';
import { WebhookReceiverModule } from './webhook-receiver/webhook-receiver.module';
import { MercadoPagoModule } from './mercadopago/mercadopago.module';
import { User } from './users/entities/user.entity';
import { Membership } from './memberships/entities/membership.entity';
import { Invitation } from './invitations/entities/invitation.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      entities: [
        Webhook,
        ExternalEvent,
        Payment,
        Subscription,
        Workspace,
        User,
        Membership,
        Invitation,
      ],
      synchronize: true,
    }),
    AuthModule,
    UsersModule,
    MembershipsModule,
    InvitationsModule,
    WebhookModule,
    ExternalEventsModule,
    PaymentsModule,
    SubscriptionsModule,
    WorkspacesModule,
    WebhookReceiverModule,
    MercadoPagoModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
