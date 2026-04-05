import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

export enum WorkspaceStatus {
  PENDING = 'pending',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  EXPIRED = 'expired',
  DISCONNECTED = 'disconnected',
}

@Entity('workspaces')
export class Workspace {
  @ApiProperty({ description: 'Unique identifier of the workspace' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: 'Workspace name' })
  @Column()
  name: string;

  @ApiProperty({ description: 'MercadoPago client ID' })
  @Column({ name: 'mp_client_id' })
  mpClientId: string;

  @ApiProperty({ description: 'MercadoPago client secret' })
  @Column({ name: 'mp_client_secret' })
  mpClientSecret: string;

  @ApiProperty({ description: 'MercadoPago access token' })
  @Column({ name: 'mp_access_token' })
  mpAccessToken: string;

  @ApiProperty({ description: 'MercadoPago refresh token', nullable: true })
  @Column({ name: 'mp_refresh_token', type: 'varchar', nullable: true })
  mpRefreshToken: string | null;

  @ApiProperty({ description: 'MercadoPago user ID', nullable: true })
  @Column({ name: 'mp_user_id', type: 'varchar', nullable: true })
  mpUserId: string | null;

  @ApiProperty({ description: 'MercadoPago user email', nullable: true })
  @Column({ name: 'mp_user_email', type: 'varchar', nullable: true })
  mpUserEmail: string | null;

  @ApiProperty({ description: 'MercadoPago user name', nullable: true })
  @Column({ name: 'mp_user_name', type: 'varchar', nullable: true })
  mpUserName: string | null;

  @ApiProperty({
    enum: WorkspaceStatus,
    description: 'Workspace connection status',
  })
  @Column({ type: 'varchar', default: WorkspaceStatus.PENDING })
  status: WorkspaceStatus;

  @ApiProperty({ description: 'Workspace creation timestamp' })
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ApiProperty({ description: 'Workspace last update timestamp' })
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
