import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Webhook } from '../webhook/entities/webhook.entity';
import {
  ExternalEvent,
  EventEnvironment,
} from '../external-events/entities/external-event.entity';
import { ExternalEventsService } from '../external-events/external-events.service';

@Injectable()
export class WebhookReceiverService {
  constructor(
    @InjectRepository(Webhook)
    private readonly webhookRepository: Repository<Webhook>,
    private readonly externalEventsService: ExternalEventsService,
  ) {}

  async receiveWebhook(
    hookUrl: string,
    payload: Record<string, any>,
    environment?: EventEnvironment,
  ): Promise<ExternalEvent> {
    const webhook = await this.webhookRepository.findOne({
      where: { hookUrl },
    });

    if (!webhook) {
      throw new NotFoundException(
        `Webhook with hook_url "${hookUrl}" not found`,
      );
    }

    const mpId = payload.data?.id?.toString() || payload.id?.toString();
    if (!mpId) {
      throw new BadRequestException(
        'Invalid webhook payload: missing event ID',
      );
    }

    const type = payload.type || 'unknown';

    const resolvedEnvironment = environment || this.resolveEnvironment(payload);

    const externalEvent = await this.externalEventsService.create({
      type,
      mp_id: mpId,
      payload,
      hook_url: hookUrl,
      processed: false,
      environment: resolvedEnvironment,
    });

    return externalEvent;
  }

  private resolveEnvironment(payload: Record<string, any>): EventEnvironment {
    if (payload.live_mode === true) {
      return EventEnvironment.PRODUCTION;
    }
    return EventEnvironment.TEST;
  }
}
