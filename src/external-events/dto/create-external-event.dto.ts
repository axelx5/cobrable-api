import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsBoolean,
  IsEnum,
} from 'class-validator';
import { EventEnvironment } from '../entities/external-event.entity';

export class CreateExternalEventDto {
  @ApiProperty({ description: 'Type of the event' })
  @IsString()
  @IsNotEmpty()
  type: string;

  @ApiProperty({ description: 'MercadoPago event identifier' })
  @IsString()
  @IsNotEmpty()
  mp_id: string;

  @ApiProperty({ description: 'Full payload from MercadoPago' })
  @IsObject()
  @IsNotEmpty()
  payload: Record<string, any>;

  @ApiProperty({
    description: 'Hook URL of the webhook that received this event',
  })
  @IsString()
  @IsNotEmpty()
  hook_url: string;

  @ApiProperty({
    description: 'Whether the event has been processed',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  processed?: boolean;

  @ApiProperty({
    enum: EventEnvironment,
    description: 'Environment of the event',
    required: false,
  })
  @IsOptional()
  @IsEnum(EventEnvironment)
  environment?: EventEnvironment;
}
