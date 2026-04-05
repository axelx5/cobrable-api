import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Invitation, InvitationStatus } from './entities/invitation.entity';
import { CreateInvitationDto } from './dto/create-invitation.dto';
import { randomUUID } from 'crypto';

@Injectable()
export class InvitationsService {
  constructor(
    @InjectRepository(Invitation)
    private invitationRepository: Repository<Invitation>,
  ) {}

  async create(createInvitationDto: CreateInvitationDto): Promise<Invitation> {
    const existingPending = await this.invitationRepository.findOne({
      where: {
        email: createInvitationDto.email,
        status: InvitationStatus.PENDING,
      },
    });

    if (existingPending) {
      throw new BadRequestException('User already has a pending invitation');
    }

    const invitation = this.invitationRepository.create({
      email: createInvitationDto.email,
      role: createInvitationDto.role,
      token: randomUUID(),
      status: InvitationStatus.PENDING,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    return this.invitationRepository.save(invitation);
  }

  async findAll(): Promise<Invitation[]> {
    return this.invitationRepository.find();
  }

  async findOne(id: string): Promise<Invitation> {
    const invitation = await this.invitationRepository.findOne({
      where: { id },
    });
    if (!invitation) {
      throw new NotFoundException(`Invitation with ID "${id}" not found`);
    }
    return invitation;
  }

  async findByToken(token: string): Promise<Invitation> {
    const invitation = await this.invitationRepository.findOne({
      where: { token, status: InvitationStatus.PENDING },
    });
    if (!invitation) {
      throw new NotFoundException('Invalid or expired invitation');
    }
    return invitation;
  }

  async remove(id: string): Promise<void> {
    const result = await this.invitationRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Invitation with ID "${id}" not found`);
    }
  }

  async expire(id: string): Promise<Invitation> {
    const invitation = await this.findOne(id);
    invitation.status = InvitationStatus.EXPIRED;
    return this.invitationRepository.save(invitation);
  }
}
