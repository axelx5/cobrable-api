import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { AuthProviderFactory } from './auth-provider.factory';
import { SupabaseAuthProvider } from './providers/supabase-auth.provider';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { User } from '../users/entities/user.entity';
import { Membership } from '../memberships/entities/membership.entity';
import { Invitation } from '../invitations/entities/invitation.entity';
import { Workspace } from '../workspaces/entities/workspace.entity';
import { Webhook } from '../webhook/entities/webhook.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Membership,
      Invitation,
      Workspace,
      Webhook,
    ]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: {
          algorithm: 'HS256',
        },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthProviderFactory,
    SupabaseAuthProvider,
    JwtAuthGuard,
  ],
  exports: [JwtAuthGuard, AuthService],
})
export class AuthModule {}
