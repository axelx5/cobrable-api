import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsInt,
  IsOptional,
} from 'class-validator';
import { SubscriptionStatus } from '../entities/subscription.entity';

export class CreateSubscriptionDto {
  @ApiProperty({ description: 'External reference (your own key)' })
  @IsString()
  @IsNotEmpty()
  external_reference: string;

  @ApiProperty({ description: 'MercadoPago preapproval identifier' })
  @IsString()
  @IsNotEmpty()
  mp_preapproval_id: string;

  @ApiProperty({ enum: SubscriptionStatus, description: 'Subscription status' })
  @IsEnum(SubscriptionStatus)
  status: SubscriptionStatus;

  @ApiProperty({ description: 'Payer email address' })
  @IsString()
  @IsNotEmpty()
  payer_email: string;

  @ApiProperty({ description: 'Amount in cents (e.g. 1000 = $10.00)' })
  @IsInt()
  @IsNotEmpty()
  amount: number;

  @ApiProperty({
    description: 'Billing frequency (TODO: revisit structure later)',
  })
  @IsString()
  @IsNotEmpty()
  frequency: string;

  @ApiProperty({
    description: 'Hook URL of the webhook that received this subscription',
  })
  @IsString()
  @IsNotEmpty()
  hook_url: string;

  @ApiProperty({
    description: 'External event ID that triggered this subscription',
    required: false,
  })
  @IsOptional()
  @IsString()
  external_event_id?: string | null;
}
