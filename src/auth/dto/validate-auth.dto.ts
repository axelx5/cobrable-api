import { IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ValidateAuthDto {
  @ApiProperty({
    description: 'External JWT from auth provider (e.g., Supabase)',
  })
  @IsString()
  @IsNotEmpty()
  external_token: string;

  @ApiProperty({ description: 'Invitation token', required: false })
  @IsOptional()
  @IsString()
  invitation_token?: string;
}
