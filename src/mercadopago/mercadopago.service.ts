import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExternalEvent } from '../external-events/entities/external-event.entity';
import { Workspace } from '../workspaces/entities/workspace.entity';
import { MercadoPagoClient } from './mercadopago.client';
import { NotificationDetail } from './interfaces/mercadopago.interfaces';

@Injectable()
export class MercadoPagoService {
  private readonly typeEndpointMap: Record<string, string> = {
    payment: 'payment',
    subscription_preapproval: 'subscription_preapproval',
    subscription_authorized_payment: 'subscription_authorized_payment',
    subscription_preapproval_plan: 'subscription_preapproval_plan',
    topic_merchant_order_wh: 'topic_merchant_order_wh',
    topic_claims_integration_wh: 'topic_claims_integration_wh',
    topic_chargebacks_wh: 'topic_chargebacks_wh',
  };

  constructor(
    @InjectRepository(ExternalEvent)
    private readonly externalEventRepository: Repository<ExternalEvent>,
    @InjectRepository(Workspace)
    private readonly workspaceRepository: Repository<Workspace>,
  ) {}

  async fetchNotificationDetails(eventId: string): Promise<NotificationDetail> {
    const event = await this.externalEventRepository.findOne({
      where: { id: eventId },
      relations: ['webhook'],
    });

    if (!event) {
      throw new NotFoundException(
        `External event with ID "${eventId}" not found`,
      );
    }

    const eventType = event.type;

    if (!this.typeEndpointMap[eventType]) {
      return { type: eventType, data: event.payload };
    }

    const workspace = await this.workspaceRepository.findOne({
      where: { id: (event.webhook as any)?.workspaceId },
    });

    if (!workspace) {
      throw new NotFoundException(
        `Workspace not found for external event "${eventId}"`,
      );
    }

    const accessToken = this.getAccessToken(workspace, event.environment);

    if (!accessToken) {
      throw new BadRequestException(
        `No MercadoPago access token configured for workspace "${workspace.id}" in ${event.environment} environment`,
      );
    }

    const client = new MercadoPagoClient(accessToken);
    const mpId = event.mpId;

    switch (eventType) {
      case 'payment':
        return {
          type: 'payment',
          data: await client.getPayment(mpId),
        };
      case 'subscription_preapproval':
        return {
          type: 'subscription_preapproval',
          data: await client.getPreapproval(mpId),
        };
      case 'subscription_authorized_payment':
        return {
          type: 'subscription_authorized_payment',
          data: await client.getAuthorizedPayment(mpId),
        };
      case 'subscription_preapproval_plan':
        return {
          type: 'subscription_preapproval_plan',
          data: await client.getPreapprovalPlan(mpId),
        };
      case 'topic_merchant_order_wh':
        return {
          type: 'topic_merchant_order_wh',
          data: await client.getOrder(mpId),
        };
      case 'topic_claims_integration_wh':
        return {
          type: 'topic_claims_integration_wh',
          data: await client.getClaim(mpId),
        };
      case 'topic_chargebacks_wh':
        return {
          type: 'topic_chargebacks_wh',
          data: await client.getChargeback(mpId),
        };
      default:
        return { type: eventType, data: event.payload };
    }
  }

  private getAccessToken(
    workspace: Workspace,
    environment: string,
  ): string | null {
    if (environment === 'production') {
      return workspace.mpAccessTokenProd;
    }

    return workspace.mpAccessTokenTest;
  }
}
