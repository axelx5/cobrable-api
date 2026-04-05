import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsEnum } from 'class-validator';
import { EventEnvironment } from '../../external-events/entities/external-event.entity';

export class WebhookPayloadDto {
  @ApiProperty({ description: 'Notification ID from MercadoPago' })
  @IsString()
  @IsNotEmpty()
  id: string;

  @ApiProperty({ description: 'Whether this is a live mode notification' })
  live_mode: boolean;

  @ApiProperty({
    description: 'Type of notification (payment, subscription, etc)',
  })
  @IsString()
  @IsNotEmpty()
  type: string;

  @ApiProperty({ description: 'Date the notification was created' })
  date_created: string;

  @ApiProperty({ description: 'Seller user ID' })
  user_id: number;

  @ApiProperty({ description: 'API version' })
  api_version: string;

  @ApiProperty({ description: 'Action that triggered the notification' })
  @IsString()
  @IsNotEmpty()
  action: string;

  @ApiProperty({ description: 'Notification data' })
  data: Record<string, any>;
}

export class WebhookQueryDto {
  @ApiProperty({
    enum: EventEnvironment,
    description: 'Environment (test or production)',
    required: false,
  })
  @IsOptional()
  @IsEnum(EventEnvironment)
  env?: EventEnvironment;

  @ApiProperty({
    description: 'Notification data ID from MercadoPago',
    required: false,
  })
  @IsOptional()
  @IsString()
  'data.id'?: string;

  @ApiProperty({ description: 'Notification type', required: false })
  @IsOptional()
  @IsString()
  type?: string;
}
