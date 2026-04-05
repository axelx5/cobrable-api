import {
  Injectable,
  NestMiddleware,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Webhook } from '../../webhook/entities/webhook.entity';
import { WebhookSignatureVerifierService } from '../webhook-signature-verifier.service';
import { EventEnvironment } from '../../external-events/entities/external-event.entity';

// TODO: Hacer la verificación de firma obligatoria en producción.
// Actualmente si el workspace no tiene secret key configurada, se permite el request
// sin verificar. En producción esto debería ser obligatorio y rechazar requests
// sin firma válida. Se puede implementar con una variable de entorno
// ENFORCE_SIGNATURE_VERIFICATION=true o verificando que el workspace tenga
// al menos una secret key configurada.

@Injectable()
export class WebhookSignatureMiddleware implements NestMiddleware {
  private readonly logger = new Logger(WebhookSignatureMiddleware.name);

  constructor(
    @InjectRepository(Webhook)
    private readonly webhookRepository: Repository<Webhook>,
    private readonly signatureVerifier: WebhookSignatureVerifierService,
  ) {}

  async use(req: Request, res: Response, next: NextFunction) {
    const hookUrl = req.params.hookUrl;
    const xSignature = req.headers['x-signature'] as string;
    const xRequestId = req.headers['x-request-id'] as string;
    const dataId = req.query['data.id'] as string;
    const envParam = req.query['env'] as string | undefined;

    if (!hookUrl) {
      throw new UnauthorizedException('Missing webhook URL');
    }

    const webhook = await this.webhookRepository.findOne({
      where: { hookUrl: hookUrl as string },
    });

    if (!webhook) {
      throw new UnauthorizedException('Webhook not found');
    }

    const environment = this.resolveEnvironment(envParam, req.body);
    const secretKey = this.getSecretKey(webhook, environment);

    if (!secretKey) {
      this.logger.warn(
        `No webhook secret configured for workspace ${webhook.workspaceId} in ${environment} environment. Skipping signature verification.`,
      );
      return next();
    }

    if (!xSignature) {
      this.logger.warn('Missing x-signature header');
      throw new UnauthorizedException('Missing signature');
    }

    try {
      const { ts, v1 } =
        this.signatureVerifier.extractSignatureData(xSignature);
      const manifest = this.signatureVerifier.buildManifest(
        dataId,
        xRequestId,
        ts,
      );
      const isValid = this.signatureVerifier.verifySignature(
        manifest,
        secretKey,
        v1,
      );

      if (!isValid) {
        this.logger.warn('Invalid webhook signature');
        throw new UnauthorizedException('Invalid signature');
      }

      next();
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      this.logger.error(`Signature verification failed: ${error.message}`);
      throw new UnauthorizedException('Invalid signature');
    }
  }

  private resolveEnvironment(
    envParam: string | undefined,
    body: any,
  ): EventEnvironment {
    if (envParam === 'prod' || envParam === 'production') {
      return EventEnvironment.PRODUCTION;
    }
    if (envParam === 'test') {
      return EventEnvironment.TEST;
    }
    if (body?.live_mode === true) {
      return EventEnvironment.PRODUCTION;
    }
    return EventEnvironment.TEST;
  }

  private getSecretKey(
    webhook: any,
    environment: EventEnvironment,
  ): string | null {
    if (environment === EventEnvironment.PRODUCTION) {
      return webhook.mpWebhookSecretProd;
    }
    return webhook.mpWebhookSecretTest;
  }
}
