import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class CreateWebhookDto {
  @ApiProperty({ description: 'Workspace identifier' })
  @IsString()
  @IsNotEmpty()
  workspace_id: string;
}
