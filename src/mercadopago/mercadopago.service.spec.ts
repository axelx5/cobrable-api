import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { MercadoPagoService } from './mercadopago.service';
import {
  ExternalEvent,
  EventEnvironment,
} from '../external-events/entities/external-event.entity';
import { Workspace } from '../workspaces/entities/workspace.entity';
import { MercadoPagoClient } from './mercadopago.client';

jest.mock('./mercadopago.client');

describe('MercadoPagoService', () => {
  let service: MercadoPagoService;
  let externalEventRepository: jest.Mocked<Repository<ExternalEvent>>;
  let workspaceRepository: jest.Mocked<Repository<Workspace>>;

  const mockWorkspace: Workspace = {
    id: 'workspace-id',
    mpAccessTokenTest: 'test-token',
    mpAccessTokenProd: 'prod-token',
  } as Workspace;

  const mockEvent = {
    id: 'event-id',
    type: 'payment',
    mpId: '123456',
    payload: {
      id: 123456,
      live_mode: false,
      type: 'payment',
      data: { id: '123456' },
    },
    environment: EventEnvironment.TEST,
    webhook: { workspaceId: 'workspace-id' },
  } as unknown as ExternalEvent;

  const mockEventNoType = {
    ...mockEvent,
    id: 'event-unknown-type',
    type: 'unknown_type',
  } as unknown as ExternalEvent;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MercadoPagoService,
        {
          provide: getRepositoryToken(ExternalEvent),
          useValue: { findOne: jest.fn() },
        },
        {
          provide: getRepositoryToken(Workspace),
          useValue: { findOne: jest.fn() },
        },
      ],
    }).compile();

    service = module.get<MercadoPagoService>(MercadoPagoService);
    externalEventRepository = module.get(getRepositoryToken(ExternalEvent));
    workspaceRepository = module.get(getRepositoryToken(Workspace));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('fetchNotificationDetails', () => {
    it('should throw NotFoundException when event is not found', async () => {
      externalEventRepository.findOne.mockResolvedValue(null);

      await expect(
        service.fetchNotificationDetails('nonexistent'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should return payload without fetch for unmapped event types', async () => {
      externalEventRepository.findOne.mockResolvedValue(mockEventNoType);

      const result =
        await service.fetchNotificationDetails('event-unknown-type');

      expect(result).toEqual({
        type: 'unknown_type',
        data: mockEventNoType.payload,
      });
    });

    it('should throw NotFoundException when workspace is not found', async () => {
      externalEventRepository.findOne.mockResolvedValue(mockEvent);
      workspaceRepository.findOne.mockResolvedValue(null);

      await expect(
        service.fetchNotificationDetails('event-id'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when access token is not configured for test environment', async () => {
      externalEventRepository.findOne.mockResolvedValue(mockEvent);
      workspaceRepository.findOne.mockResolvedValue({
        ...mockWorkspace,
        mpAccessTokenTest: null,
      } as Workspace);

      await expect(
        service.fetchNotificationDetails('event-id'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when access token is not configured for production environment', async () => {
      const prodEvent = {
        ...mockEvent,
        environment: EventEnvironment.PRODUCTION,
      } as unknown as ExternalEvent;

      externalEventRepository.findOne.mockResolvedValue(prodEvent);
      workspaceRepository.findOne.mockResolvedValue({
        ...mockWorkspace,
        mpAccessTokenProd: null,
      } as Workspace);

      await expect(
        service.fetchNotificationDetails('event-id'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should call getPayment for payment event type', async () => {
      const mockPayment = { id: '123456', status: 'approved' };
      const MockClient = MercadoPagoClient as jest.MockedClass<
        typeof MercadoPagoClient
      >;
      const mockInstance = {
        getPayment: jest.fn().mockResolvedValue(mockPayment),
      } as any;
      MockClient.mockImplementation(() => mockInstance);

      externalEventRepository.findOne.mockResolvedValue(mockEvent);
      workspaceRepository.findOne.mockResolvedValue(mockWorkspace);

      const result = await service.fetchNotificationDetails('event-id');

      expect(MockClient).toHaveBeenCalledWith('test-token');
      expect(mockInstance.getPayment).toHaveBeenCalledWith('123456');
      expect(result).toEqual({ type: 'payment', data: mockPayment });
    });

    it('should call getPreapproval for subscription_preapproval event type', async () => {
      const preapprovalEvent = {
        ...mockEvent,
        type: 'subscription_preapproval',
        mpId: 'pre-123',
      } as unknown as ExternalEvent;

      const mockPreapproval = { id: 'pre-123', status: 'authorized' };
      const MockClient = MercadoPagoClient as jest.MockedClass<
        typeof MercadoPagoClient
      >;
      const mockInstance = {
        getPreapproval: jest.fn().mockResolvedValue(mockPreapproval),
      } as any;
      MockClient.mockImplementation(() => mockInstance);

      externalEventRepository.findOne.mockResolvedValue(preapprovalEvent);
      workspaceRepository.findOne.mockResolvedValue(mockWorkspace);

      const result = await service.fetchNotificationDetails('event-id');

      expect(MockClient).toHaveBeenCalledWith('test-token');
      expect(mockInstance.getPreapproval).toHaveBeenCalledWith('pre-123');
      expect(result).toEqual({
        type: 'subscription_preapproval',
        data: mockPreapproval,
      });
    });

    it('should call getAuthorizedPayment for subscription_authorized_payment event type', async () => {
      const authPaymentEvent = {
        ...mockEvent,
        type: 'subscription_authorized_payment',
        mpId: 'auth-123',
      } as unknown as ExternalEvent;

      const mockAuthPayment = { id: 'auth-123', status: 'approved' };
      const MockClient = MercadoPagoClient as jest.MockedClass<
        typeof MercadoPagoClient
      >;
      const mockInstance = {
        getAuthorizedPayment: jest.fn().mockResolvedValue(mockAuthPayment),
      } as any;
      MockClient.mockImplementation(() => mockInstance);

      externalEventRepository.findOne.mockResolvedValue(authPaymentEvent);
      workspaceRepository.findOne.mockResolvedValue(mockWorkspace);

      const result = await service.fetchNotificationDetails('event-id');

      expect(mockInstance.getAuthorizedPayment).toHaveBeenCalledWith(
        'auth-123',
      );
      expect(result).toEqual({
        type: 'subscription_authorized_payment',
        data: mockAuthPayment,
      });
    });

    it('should call getPreapprovalPlan for subscription_preapproval_plan event type', async () => {
      const planEvent = {
        ...mockEvent,
        type: 'subscription_preapproval_plan',
        mpId: 'plan-123',
      } as unknown as ExternalEvent;

      const mockPlan = { id: 'plan-123', status: 'active' };
      const MockClient = MercadoPagoClient as jest.MockedClass<
        typeof MercadoPagoClient
      >;
      const mockInstance = {
        getPreapprovalPlan: jest.fn().mockResolvedValue(mockPlan),
      } as any;
      MockClient.mockImplementation(() => mockInstance);

      externalEventRepository.findOne.mockResolvedValue(planEvent);
      workspaceRepository.findOne.mockResolvedValue(mockWorkspace);

      const result = await service.fetchNotificationDetails('event-id');

      expect(mockInstance.getPreapprovalPlan).toHaveBeenCalledWith('plan-123');
      expect(result).toEqual({
        type: 'subscription_preapproval_plan',
        data: mockPlan,
      });
    });

    it('should use production token when environment is production', async () => {
      const prodEvent = {
        ...mockEvent,
        environment: EventEnvironment.PRODUCTION,
      } as unknown as ExternalEvent;

      const mockPayment = { id: '123456', status: 'approved' };
      const MockClient = MercadoPagoClient as jest.MockedClass<
        typeof MercadoPagoClient
      >;
      const mockInstance = {
        getPayment: jest.fn().mockResolvedValue(mockPayment),
      } as any;
      MockClient.mockImplementation(() => mockInstance);

      externalEventRepository.findOne.mockResolvedValue(prodEvent);
      workspaceRepository.findOne.mockResolvedValue(mockWorkspace);

      await service.fetchNotificationDetails('event-id');

      expect(MockClient).toHaveBeenCalledWith('prod-token');
    });
  });
});
