import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsEmail, IsEnum } from 'class-validator';

export class CreateInvitationDto {
  @ApiProperty({ description: 'Email of the invited user' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    enum: ['owner', 'admin', 'viewer'],
    description: 'Role to assign',
  })
  @IsString()
  @IsNotEmpty()
  role: string;
}
