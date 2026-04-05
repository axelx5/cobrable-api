import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { User } from '../users/entities/user.entity';
import { Membership } from '../memberships/entities/membership.entity';
import {
  Invitation,
  InvitationStatus,
} from '../invitations/entities/invitation.entity';
import {
  Workspace,
  WorkspaceStatus,
} from '../workspaces/entities/workspace.entity';
import { Webhook } from '../webhook/entities/webhook.entity';
import { AuthProviderFactory } from './auth-provider.factory';
import { randomUUID } from 'crypto';

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    private authProviderFactory: AuthProviderFactory,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Membership)
    private membershipRepository: Repository<Membership>,
    @InjectRepository(Invitation)
    private invitationRepository: Repository<Invitation>,
    @InjectRepository(Workspace)
    private workspaceRepository: Repository<Workspace>,
    @InjectRepository(Webhook)
    private webhookRepository: Repository<Webhook>,
  ) {}

  async validateAndLogin(externalToken: string, invitationToken?: string) {
    const provider = this.authProviderFactory.getProvider();
    const authUser = await provider.validateToken(externalToken);

    let user = await this.userRepository.findOne({
      where: { authProviderId: authUser.providerId },
    });

    if (!user && !invitationToken) {
      throw new UnauthorizedException(
        'No invitation token provided for new user',
      );
    }

    if (!user && invitationToken) {
      const invitation = await this.invitationRepository.findOne({
        where: { token: invitationToken, status: InvitationStatus.PENDING },
      });

      if (!invitation) {
        throw new BadRequestException('Invalid or expired invitation');
      }

      if (invitation.email !== authUser.email) {
        throw new BadRequestException('Email does not match invitation');
      }

      user = this.userRepository.create({
        authProviderId: authUser.providerId,
        email: authUser.email,
        name: authUser.name || null,
      });
      user = await this.userRepository.save(user);

      const workspace = this.workspaceRepository.create({
        name: `${authUser.name || authUser.email}'s workspace`,
        mpClientId: '',
        mpClientSecret: '',
        mpAccessToken: '',
        status: WorkspaceStatus.PENDING,
      });
      const savedWorkspace = await this.workspaceRepository.save(workspace);

      const webhook = this.webhookRepository.create({
        workspaceId: savedWorkspace.id,
        hookUrl: randomUUID(),
      });
      await this.webhookRepository.save(webhook);

      const membership = this.membershipRepository.create({
        userId: user.id,
        workspaceId: savedWorkspace.id,
        role: invitation.role,
      });
      await this.membershipRepository.save(membership);

      invitation.status = InvitationStatus.ACCEPTED;
      await this.invitationRepository.save(invitation);
    }

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const memberships = await this.membershipRepository.find({
      where: { userId: user.id },
      relations: ['workspace'],
    });

    const payload = {
      sub: user.id,
      email: user.email,
      memberships: memberships.map((m) => ({
        workspaceId: m.workspaceId,
        role: m.role,
      })),
    };

    const expiresIn = this.configService.get<string>('JWT_EXPIRES_IN', '15m');
    const refreshExpiresIn = this.configService.get<string>(
      'JWT_REFRESH_EXPIRES_IN',
      '7d',
    );

    const accessToken = this.jwtService.sign(payload, {
      expiresIn: expiresIn as any,
    });

    const refreshToken = this.jwtService.sign(
      { sub: user.id, type: 'refresh' },
      { expiresIn: refreshExpiresIn as any },
    );

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
      memberships: memberships.map((m) => ({
        workspaceId: m.workspaceId,
        role: m.role,
      })),
    };
  }

  async refreshTokens(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken);
      if (payload.type !== 'refresh') {
        throw new UnauthorizedException('Invalid token type');
      }

      const user = await this.userRepository.findOne({
        where: { id: payload.sub },
      });
      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      const memberships = await this.membershipRepository.find({
        where: { userId: user.id },
        relations: ['workspace'],
      });

      const newPayload = {
        sub: user.id,
        email: user.email,
        memberships: memberships.map((m) => ({
          workspaceId: m.workspaceId,
          role: m.role,
        })),
      };

      const accessToken = this.jwtService.sign(newPayload, {
        expiresIn: this.configService.get<string>(
          'JWT_EXPIRES_IN',
          '15m',
        ) as any,
      });

      const newRefreshToken = this.jwtService.sign(
        { sub: user.id, type: 'refresh' },
        {
          expiresIn: this.configService.get<string>(
            'JWT_REFRESH_EXPIRES_IN',
            '7d',
          ) as any,
        },
      );

      return {
        access_token: accessToken,
        refresh_token: newRefreshToken,
      };
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  async getMe(userId: string) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const memberships = await this.membershipRepository.find({
      where: { userId: user.id },
      relations: ['workspace'],
    });

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      memberships: memberships.map((m) => ({
        workspaceId: m.workspaceId,
        role: m.role,
        workspace: m.workspace,
      })),
    };
  }
}
