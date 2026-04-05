import { Controller, Post, Get, Body, Headers } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { ValidateAuthDto } from './dto/validate-auth.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('validate')
  @ApiOperation({ summary: 'Validate external JWT and get internal tokens' })
  @ApiResponse({ status: 200, description: 'Tokens issued successfully' })
  @ApiResponse({ status: 401, description: 'Invalid token or invitation' })
  async validate(@Body() validateAuthDto: ValidateAuthDto) {
    return this.authService.validateAndLogin(
      validateAuthDto.external_token,
      validateAuthDto.invitation_token,
    );
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Refresh internal access token' })
  @ApiResponse({ status: 200, description: 'Tokens refreshed successfully' })
  @ApiResponse({ status: 401, description: 'Invalid refresh token' })
  async refresh(@Body('refresh_token') refreshToken: string) {
    return this.authService.refreshTokens(refreshToken);
  }

  @Get('me')
  @ApiOperation({ summary: 'Get current user info and memberships' })
  @ApiHeader({ name: 'Authorization', description: 'Bearer <internal_jwt>' })
  @ApiResponse({ status: 200, description: 'User info retrieved' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async me(@Headers('x-user-id') userId: string) {
    return this.authService.getMe(userId);
  }
}
