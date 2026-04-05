import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WebhookReceiverService } from './webhook-receiver.service';
import { Webhook } from '../webhook/entities/webhook.entity';
import {
  ExternalEvent,
  EventEnvironment,
} from '../external-events/entities/external-event.entity';
import { ExternalEventsService } from '../external-events/external-events.service';

describe('WebhookReceiverService', () => {
  let service: WebhookReceiverService;
  let webhookRepository: jest.Mocked<Repository<Webhook>>;
  let externalEventsService: jest.Mocked<ExternalEventsService>;

  const mockWebhook: Webhook = {
    id: 'webhook-id',
    workspaceId: 'workspace-id',
    hookUrl: 'test-hook-url',
    createdAt: new Date(),
    updatedAt: new Date(),
  } as Webhook;

  const mockPaymentPayload = {
    id: 12345,
    live_mode: true,
    type: 'payment',
    date_created: '2024-01-01T10:00:00.000Z',
    user_id: 44444,
    api_version: 'v1',
    action: 'payment.created',
    data: { id: '999999' },
  };

  const mockSubscriptionPayload = {
    id: 67890,
    live_mode: false,
    type: 'subscription_preapproval',
    date_created: '2024-01-01T10:00:00.000Z',
    user_id: 44444,
    api_version: 'v1',
    action: 'subscription_preapproval.created',
    data: { id: '888888' },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WebhookReceiverService,
        {
          provide: getRepositoryToken(Webhook),
          useValue: {
            findOne: jest.fn(),
          },
        },
        {
          provide: ExternalEventsService,
          useValue: {
            create: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<WebhookReceiverService>(WebhookReceiverService);
    webhookRepository = module.get(getRepositoryToken(Webhook));
    externalEventsService = module.get(ExternalEventsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('receiveWebhook', () => {
    it('should create external_event with production environment when live_mode is true', async () => {
      webhookRepository.findOne.mockResolvedValue(mockWebhook);
      externalEventsService.create.mockResolvedValue({
        id: 'event-id',
        type: 'payment',
        mpId: '999999',
        payload: mockPaymentPayload,
        hookUrl: 'test-hook-url',
        processed: false,
        environment: EventEnvironment.PRODUCTION,
        createdAt: new Date(),
      } as ExternalEvent);

      const result = await service.receiveWebhook(
        'test-hook-url',
        mockPaymentPayload,
      );

      expect(result.environment).toBe(EventEnvironment.PRODUCTION);
      expect(externalEventsService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'payment',
          mp_id: '999999',
          payload: mockPaymentPayload,
          hook_url: 'test-hook-url',
          processed: false,
          environment: EventEnvironment.PRODUCTION,
        }),
      );
    });

    it('should create external_event with test environment when live_mode is false', async () => {
      webhookRepository.findOne.mockResolvedValue(mockWebhook);
      externalEventsService.create.mockResolvedValue({
        id: 'event-id',
        type: 'subscription_preapproval',
        mpId: '888888',
        payload: mockSubscriptionPayload,
        hookUrl: 'test-hook-url',
        processed: false,
        environment: EventEnvironment.TEST,
        createdAt: new Date(),
      } as ExternalEvent);

      const result = await service.receiveWebhook(
        'test-hook-url',
        mockSubscriptionPayload,
      );

      expect(result.environment).toBe(EventEnvironment.TEST);
      expect(externalEventsService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'subscription_preapproval',
          mp_id: '888888',
          payload: mockSubscriptionPayload,
          hook_url: 'test-hook-url',
          processed: false,
          environment: EventEnvironment.TEST,
        }),
      );
    });

    it('should use explicit environment from query param over live_mode', async () => {
      webhookRepository.findOne.mockResolvedValue(mockWebhook);
      externalEventsService.create.mockResolvedValue({
        id: 'event-id',
        type: 'payment',
        mpId: '999999',
        payload: mockPaymentPayload,
        hookUrl: 'test-hook-url',
        processed: false,
        environment: EventEnvironment.TEST,
        createdAt: new Date(),
      } as ExternalEvent);

      const result = await service.receiveWebhook(
        'test-hook-url',
        mockPaymentPayload,
        EventEnvironment.TEST,
      );

      expect(result.environment).toBe(EventEnvironment.TEST);
    });

    it('should throw NotFoundException when webhook is not found', async () => {
      webhookRepository.findOne.mockResolvedValue(null);

      await expect(
        service.receiveWebhook('invalid-hook-url', mockPaymentPayload),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when payload has no event ID', async () => {
      webhookRepository.findOne.mockResolvedValue(mockWebhook);

      const invalidPayload = {
        type: 'payment',
        data: {},
      };

      await expect(
        service.receiveWebhook('test-hook-url', invalidPayload),
      ).rejects.toThrow(BadRequestException);
    });

    it('should handle different event types correctly', async () => {
      webhookRepository.findOne.mockResolvedValue(mockWebhook);

      const eventTypes = [
        { type: 'payment', action: 'payment.created' },
        {
          type: 'subscription_preapproval',
          action: 'subscription_preapproval.created',
        },
        {
          type: 'subscription_authorized_payment',
          action: 'subscription_authorized_payment.created',
        },
        { type: 'mp-connect', action: 'mp-connect.created' },
      ];

      for (const eventType of eventTypes) {
        const payload = {
          id: 111,
          live_mode: false,
          type: eventType.type,
          date_created: '2024-01-01T10:00:00.000Z',
          user_id: 44444,
          api_version: 'v1',
          action: eventType.action,
          data: { id: '123' },
        };

        externalEventsService.create.mockResolvedValue({
          id: 'event-id',
          type: eventType.type,
          mpId: '123',
          payload,
          hookUrl: 'test-hook-url',
          processed: false,
          environment: EventEnvironment.TEST,
          createdAt: new Date(),
        } as ExternalEvent);

        const result = await service.receiveWebhook('test-hook-url', payload);

        expect(result.type).toBe(eventType.type);
        expect(externalEventsService.create).toHaveBeenCalledWith(
          expect.objectContaining({
            type: eventType.type,
            mp_id: '123',
          }),
        );
      }
    });

    it('should default to TEST environment when live_mode is missing', async () => {
      webhookRepository.findOne.mockResolvedValue(mockWebhook);

      const payloadWithoutLiveMode = {
        id: 12345,
        type: 'payment',
        date_created: '2024-01-01T10:00:00.000Z',
        user_id: 44444,
        api_version: 'v1',
        action: 'payment.created',
        data: { id: '777777' },
      };

      externalEventsService.create.mockResolvedValue({
        id: 'event-id',
        type: 'payment',
        mpId: '777777',
        payload: payloadWithoutLiveMode,
        hookUrl: 'test-hook-url',
        processed: false,
        environment: EventEnvironment.TEST,
        createdAt: new Date(),
      } as ExternalEvent);

      const result = await service.receiveWebhook(
        'test-hook-url',
        payloadWithoutLiveMode,
      );

      expect(result.environment).toBe(EventEnvironment.TEST);
    });

    it('should extract mp_id from data.id', async () => {
      webhookRepository.findOne.mockResolvedValue(mockWebhook);
      externalEventsService.create.mockResolvedValue({
        id: 'event-id',
        type: 'payment',
        mpId: '999999',
        payload: mockPaymentPayload,
        hookUrl: 'test-hook-url',
        processed: false,
        environment: EventEnvironment.PRODUCTION,
        createdAt: new Date(),
      } as ExternalEvent);

      await service.receiveWebhook('test-hook-url', mockPaymentPayload);

      expect(externalEventsService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          mp_id: '999999',
        }),
      );
    });

    it('should extract mp_id from payload.id when data.id is missing', async () => {
      webhookRepository.findOne.mockResolvedValue(mockWebhook);

      const payloadWithTopLevelId = {
        id: 555555,
        live_mode: true,
        type: 'payment',
        date_created: '2024-01-01T10:00:00.000Z',
        user_id: 44444,
        api_version: 'v1',
        action: 'payment.created',
        data: {},
      };

      externalEventsService.create.mockResolvedValue({
        id: 'event-id',
        type: 'payment',
        mpId: '555555',
        payload: payloadWithTopLevelId,
        hookUrl: 'test-hook-url',
        processed: false,
        environment: EventEnvironment.PRODUCTION,
        createdAt: new Date(),
      } as ExternalEvent);

      await service.receiveWebhook('test-hook-url', payloadWithTopLevelId);

      expect(externalEventsService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          mp_id: '555555',
        }),
      );
    });
  });
});
