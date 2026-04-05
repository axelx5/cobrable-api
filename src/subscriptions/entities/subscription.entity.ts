import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Webhook } from '../../webhook/entities/webhook.entity';
import { ExternalEvent } from '../../external-events/entities/external-event.entity';

export enum SubscriptionStatus {
  ACTIVE = 'active',
  PAUSED = 'paused',
  CANCELLED = 'cancelled',
}

@Entity('subscriptions')
export class Subscription {
  @ApiProperty({ description: 'Unique identifier of the subscription' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: 'External reference (your own key)' })
  @Column({ name: 'external_reference' })
  externalReference: string;

  @ApiProperty({ description: 'MercadoPago preapproval identifier' })
  @Column({ name: 'mp_preapproval_id' })
  mpPreapprovalId: string;

  @ApiProperty({ enum: SubscriptionStatus, description: 'Subscription status' })
  @Column({ type: 'varchar', default: SubscriptionStatus.ACTIVE })
  status: SubscriptionStatus;

  @ApiProperty({ description: 'Payer email address' })
  @Column({ name: 'payer_email' })
  payerEmail: string;

  @ApiProperty({ description: 'Amount in cents (e.g. 1000 = $10.00)' })
  @Column({ type: 'integer' })
  amount: number;

  @ApiProperty({
    description: 'Billing frequency (TODO: revisit structure later)',
  })
  @Column()
  frequency: string;

  @ApiProperty({ description: 'Subscription creation timestamp' })
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ApiProperty({ description: 'Subscription last update timestamp' })
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @ApiProperty({
    description: 'Hook URL of the webhook that received this subscription',
  })
  @Column({ name: 'hook_url' })
  hookUrl: string;

  @ManyToOne(() => Webhook, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'hook_url', referencedColumnName: 'hookUrl' })
  webhook: Webhook;

  @ApiProperty({
    description: 'External event that triggered this subscription',
    nullable: true,
  })
  @Column({ name: 'external_event_id', type: 'uuid', nullable: true })
  externalEventId: string | null;

  @ManyToOne(() => ExternalEvent, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'external_event_id' })
  externalEvent: ExternalEvent;
}
