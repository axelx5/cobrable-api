import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Workspace } from './entities/workspace.entity';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto';

@Injectable()
export class WorkspacesService {
  constructor(
    @InjectRepository(Workspace)
    private readonly workspaceRepository: Repository<Workspace>,
  ) {}

  async create(createWorkspaceDto: CreateWorkspaceDto): Promise<Workspace> {
    const workspace = this.workspaceRepository.create({
      name: createWorkspaceDto.name,
      mpClientId: createWorkspaceDto.mp_client_id,
      mpClientSecret: createWorkspaceDto.mp_client_secret,
      mpAccessToken: createWorkspaceDto.mp_access_token,
      mpRefreshToken: createWorkspaceDto.mp_refresh_token ?? null,
      mpUserId: createWorkspaceDto.mp_user_id ?? null,
      mpUserEmail: createWorkspaceDto.mp_user_email ?? null,
      mpUserName: createWorkspaceDto.mp_user_name ?? null,
      status: createWorkspaceDto.status,
    });
    return this.workspaceRepository.save(workspace);
  }

  async findAll(): Promise<Workspace[]> {
    return this.workspaceRepository.find();
  }

  async findOne(id: string): Promise<Workspace> {
    const workspace = await this.workspaceRepository.findOne({ where: { id } });
    if (!workspace) {
      throw new NotFoundException(`Workspace with ID "${id}" not found`);
    }
    return workspace;
  }

  async update(
    id: string,
    updateWorkspaceDto: UpdateWorkspaceDto,
  ): Promise<Workspace> {
    const workspace = await this.findOne(id);
    Object.assign(workspace, updateWorkspaceDto);
    return this.workspaceRepository.save(workspace);
  }

  async remove(id: string): Promise<void> {
    const result = await this.workspaceRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Workspace with ID "${id}" not found`);
    }
  }
}
