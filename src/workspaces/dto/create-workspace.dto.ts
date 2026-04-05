import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsEnum } from 'class-validator';
import { WorkspaceStatus } from '../entities/workspace.entity';

export class CreateWorkspaceDto {
  @ApiProperty({ description: 'Workspace name' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'MercadoPago client ID' })
  @IsString()
  @IsNotEmpty()
  mp_client_id: string;

  @ApiProperty({ description: 'MercadoPago client secret' })
  @IsString()
  @IsNotEmpty()
  mp_client_secret: string;

  @ApiProperty({ description: 'MercadoPago access token' })
  @IsString()
  @IsNotEmpty()
  mp_access_token: string;

  @ApiProperty({ description: 'MercadoPago refresh token', required: false })
  @IsOptional()
  @IsString()
  mp_refresh_token?: string | null;

  @ApiProperty({ description: 'MercadoPago user ID', required: false })
  @IsOptional()
  @IsString()
  mp_user_id?: string | null;

  @ApiProperty({ description: 'MercadoPago user email', required: false })
  @IsOptional()
  @IsString()
  mp_user_email?: string | null;

  @ApiProperty({ description: 'MercadoPago user name', required: false })
  @IsOptional()
  @IsString()
  mp_user_name?: string | null;

  @ApiProperty({
    enum: WorkspaceStatus,
    description: 'Workspace connection status',
    required: false,
  })
  @IsOptional()
  @IsEnum(WorkspaceStatus)
  status?: WorkspaceStatus;
}
