import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsNumber,
} from 'class-validator';
import { PaymentStatus } from '../entities/payment.entity';

export class CreatePaymentDto {
  @ApiProperty({ description: 'MercadoPago payment identifier' })
  @IsString()
  @IsNotEmpty()
  mp_payment_id: string;

  @ApiProperty({ description: 'Subscription identifier', required: false })
  @IsOptional()
  @IsString()
  subscription_id?: string | null;

  @ApiProperty({ enum: PaymentStatus, description: 'Payment status' })
  @IsEnum(PaymentStatus)
  status: PaymentStatus;

  @ApiProperty({
    description: 'Reason for the payment status',
    required: false,
  })
  @IsOptional()
  @IsString()
  reason?: string | null;

  @ApiProperty({ description: 'Payment attempt number' })
  @IsNumber()
  @IsNotEmpty()
  attempt: number;

  @ApiProperty({
    description: 'Hook URL of the webhook that received this payment',
  })
  @IsString()
  @IsNotEmpty()
  hook_url: string;

  @ApiProperty({
    description: 'External event ID that triggered this payment',
    required: false,
  })
  @IsOptional()
  @IsString()
  external_event_id?: string | null;
}
