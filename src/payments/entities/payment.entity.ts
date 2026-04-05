import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Webhook } from '../../webhook/entities/webhook.entity';
import { ExternalEvent } from '../../external-events/entities/external-event.entity';

export enum PaymentStatus {
  APPROVED = 'approved',
  REJECTED = 'rejected',
  PENDING = 'pending',
}

@Entity('payments')
export class Payment {
  @ApiProperty({ description: 'Unique identifier of the payment' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: 'MercadoPago payment identifier' })
  @Column({ name: 'mp_payment_id' })
  mpPaymentId: string;

  @ApiProperty({ description: 'Subscription identifier', nullable: true })
  @Column({ name: 'subscription_id', type: 'varchar', nullable: true })
  subscriptionId: string | null;

  @ApiProperty({ enum: PaymentStatus, description: 'Payment status' })
  @Column({ type: 'varchar', default: PaymentStatus.PENDING })
  status: PaymentStatus;

  @ApiProperty({ description: 'Reason for the payment status', nullable: true })
  @Column({ type: 'varchar', nullable: true })
  reason: string | null;

  @ApiProperty({ description: 'Payment attempt number' })
  @Column({ default: 1 })
  attempt: number;

  @ApiProperty({ description: 'Payment creation timestamp' })
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ApiProperty({
    description: 'Hook URL of the webhook that received this payment',
  })
  @Column({ name: 'hook_url' })
  hookUrl: string;

  @ManyToOne(() => Webhook, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'hook_url', referencedColumnName: 'hookUrl' })
  webhook: Webhook;

  @ApiProperty({ description: 'External event that triggered this payment' })
  @Column({ name: 'external_event_id', type: 'uuid', nullable: true })
  externalEventId: string | null;

  @ManyToOne(() => ExternalEvent, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'external_event_id' })
  externalEvent: ExternalEvent;
}
