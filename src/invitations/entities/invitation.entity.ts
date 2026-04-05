import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

export enum InvitationStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  EXPIRED = 'expired',
}

@Entity('invitations')
export class Invitation {
  @ApiProperty({ description: 'Unique identifier of the invitation' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: 'Email of the invited user' })
  @Column()
  email: string;

  @ApiProperty({
    enum: ['owner', 'admin', 'viewer'],
    description: 'Role to assign',
  })
  @Column({ type: 'varchar' })
  role: string;

  @ApiProperty({ description: 'Unique invitation token' })
  @Column({ unique: true })
  token: string;

  @ApiProperty({ enum: InvitationStatus, description: 'Invitation status' })
  @Column({ type: 'varchar', default: InvitationStatus.PENDING })
  status: InvitationStatus;

  @ApiProperty({ description: 'Invitation expiration timestamp' })
  @Column({ name: 'expires_at' })
  expiresAt: Date;

  @ApiProperty({ description: 'Invitation creation timestamp' })
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
