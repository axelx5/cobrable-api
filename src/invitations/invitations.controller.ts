import { Controller, Get, Post, Body, Param, Delete } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { InvitationsService } from './invitations.service';
import { CreateInvitationDto } from './dto/create-invitation.dto';
import { Invitation } from './entities/invitation.entity';

@ApiTags('invitations')
@Controller('invitations')
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new invitation' })
  @ApiResponse({
    status: 201,
    description: 'Invitation created successfully',
    type: Invitation,
  })
  @ApiResponse({
    status: 400,
    description: 'User already has a pending invitation',
  })
  create(
    @Body() createInvitationDto: CreateInvitationDto,
  ): Promise<Invitation> {
    return this.invitationsService.create(createInvitationDto);
  }

  @Get()
  @ApiOperation({ summary: 'List all invitations' })
  @ApiResponse({
    status: 200,
    description: 'List of invitations',
    type: [Invitation],
  })
  findAll(): Promise<Invitation[]> {
    return this.invitationsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an invitation by ID' })
  @ApiParam({ name: 'id', description: 'Invitation UUID' })
  @ApiResponse({
    status: 200,
    description: 'Invitation found',
    type: Invitation,
  })
  @ApiResponse({ status: 404, description: 'Invitation not found' })
  findOne(@Param('id') id: string): Promise<Invitation> {
    return this.invitationsService.findOne(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Cancel an invitation' })
  @ApiParam({ name: 'id', description: 'Invitation UUID' })
  @ApiResponse({
    status: 200,
    description: 'Invitation cancelled successfully',
  })
  @ApiResponse({ status: 404, description: 'Invitation not found' })
  remove(@Param('id') id: string): Promise<void> {
    return this.invitationsService.remove(id);
  }
}
