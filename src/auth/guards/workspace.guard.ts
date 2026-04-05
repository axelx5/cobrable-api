import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Membership } from '../../memberships/entities/membership.entity';

@Injectable()
export class WorkspaceGuard implements CanActivate {
  constructor(
    @InjectRepository(Membership)
    private membershipRepository: Repository<Membership>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    const workspaceId = request.headers['x-workspace-id'];
    if (!workspaceId) {
      throw new ForbiddenException('Missing workspace ID');
    }

    const membership = await this.membershipRepository.findOne({
      where: { userId: user.id, workspaceId },
    });

    if (!membership) {
      throw new ForbiddenException(
        'User does not have access to this workspace',
      );
    }

    request.membership = membership;
    return true;
  }
}
