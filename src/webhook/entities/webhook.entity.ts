import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

@Entity('webhooks')
export class Webhook {
  @ApiProperty({ description: 'Unique identifier of the webhook' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: 'Workspace identifier' })
  @Column({ name: 'workspace_id' })
  workspaceId: string;

  @ApiProperty({
    description: 'Unique hook URL identifier for receiving notifications',
  })
  @Column({ name: 'hook_url', unique: true })
  hookUrl: string;

  @ApiProperty({ description: 'Webhook creation timestamp' })
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ApiProperty({ description: 'Webhook last update timestamp' })
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
