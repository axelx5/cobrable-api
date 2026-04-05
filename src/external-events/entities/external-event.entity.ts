import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Webhook } from '../../webhook/entities/webhook.entity';

export enum EventEnvironment {
  TEST = 'test',
  PRODUCTION = 'production',
}

@Entity('external_events')
export class ExternalEvent {
  @ApiProperty({ description: 'Unique identifier of the external event' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({
    description: 'Type of the event (e.g., payment, subscription)',
  })
  @Column()
  type: string;

  @ApiProperty({ description: 'MercadoPago event identifier' })
  @Column({ name: 'mp_id' })
  mpId: string;

  @ApiProperty({ description: 'Full payload from MercadoPago' })
  @Column({ type: 'jsonb' })
  payload: Record<string, any>;

  @ApiProperty({ description: 'Whether the event has been processed' })
  @Column({ default: false })
  processed: boolean;

  @ApiProperty({
    enum: EventEnvironment,
    description: 'Environment of the event (test or production)',
  })
  @Column({ type: 'varchar', default: EventEnvironment.TEST })
  environment: EventEnvironment;

  @ApiProperty({
    description: 'MercadoPago site ID (MLA, MLB, MLM, etc)',
    nullable: true,
  })
  @Column({ name: 'site_id', type: 'varchar', nullable: true })
  siteId: string | null;

  @ApiProperty({ description: 'Event creation timestamp' })
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ApiProperty({
    description: 'Hook URL of the webhook that received this event',
  })
  @Column({ name: 'hook_url' })
  hookUrl: string;

  @ManyToOne(() => Webhook, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'hook_url', referencedColumnName: 'hookUrl' })
  webhook: Webhook;

  @OneToMany('Subscription', 'externalEvent')
  subscriptions: any[];
}
