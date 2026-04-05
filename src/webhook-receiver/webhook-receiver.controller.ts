import {
  Controller,
  Post,
  Param,
  Body,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { WebhookReceiverService } from './webhook-receiver.service';
import { EventEnvironment } from '../external-events/entities/external-event.entity';
import { ExternalEvent } from '../external-events/entities/external-event.entity';

@ApiTags('webhook-receiver')
@Controller('webhooks/incoming')
export class WebhookReceiverController {
  constructor(
    private readonly webhookReceiverService: WebhookReceiverService,
  ) {}

  @Post(':hookUrl')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Receive MercadoPago webhook notification' })
  @ApiParam({ name: 'hookUrl', description: 'Webhook hook_url identifier' })
  @ApiResponse({
    status: 200,
    description: 'Webhook received successfully',
    type: ExternalEvent,
  })
  @ApiResponse({ status: 404, description: 'Webhook not found' })
  @ApiResponse({ status: 400, description: 'Invalid payload' })
  async receiveWebhook(
    @Param('hookUrl') hookUrl: string,
    @Body() payload: Record<string, any>,
    @Query('env') env?: EventEnvironment,
  ): Promise<ExternalEvent> {
    return this.webhookReceiverService.receiveWebhook(hookUrl, payload, env);
  }
}
