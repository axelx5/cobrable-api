import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UnauthorizedException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { WebhookSignatureMiddleware } from './webhook-signature.middleware';
import { Webhook } from '../../webhook/entities/webhook.entity';
import { WebhookSignatureVerifierService } from '../webhook-signature-verifier.service';
import { EventEnvironment } from '../../external-events/entities/external-event.entity';

describe('WebhookSignatureMiddleware', () => {
  let middleware: WebhookSignatureMiddleware;
  let webhookRepository: jest.Mocked<Repository<Webhook>>;
  let signatureVerifier: jest.Mocked<WebhookSignatureVerifierService>;

  const mockWebhook = {
    id: 'webhook-id',
    workspaceId: 'workspace-id',
    hookUrl: 'test-hook-url',
    mpWebhookSecretTest: 'test-secret-key',
    mpWebhookSecretProd: 'prod-secret-key',
  } as Webhook;

  const mockWebhookNoSecret = {
    id: 'webhook-id',
    workspaceId: 'workspace-id',
    hookUrl: 'test-hook-url',
    mpWebhookSecretTest: null,
    mpWebhookSecretProd: null,
  } as Webhook;

  const mockReq = (overrides: any = {}) => {
    const defaults = {
      params: { hookUrl: 'test-hook-url' },
      query: {},
      headers: {},
      body: {},
    };
    return { ...defaults, ...overrides };
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WebhookSignatureMiddleware,
        {
          provide: getRepositoryToken(Webhook),
          useValue: {
            findOne: jest.fn(),
          },
        },
        {
          provide: WebhookSignatureVerifierService,
          useValue: {
            extractSignatureData: jest.fn(),
            buildManifest: jest.fn(),
            verifySignature: jest.fn(),
          },
        },
      ],
    }).compile();

    middleware = module.get<WebhookSignatureMiddleware>(
      WebhookSignatureMiddleware,
    );
    webhookRepository = module.get(getRepositoryToken(Webhook));
    signatureVerifier = module.get(WebhookSignatureVerifierService);
  });

  it('should be defined', () => {
    expect(middleware).toBeDefined();
  });

  describe('use', () => {
    it('should call next() when no secret key is configured', async () => {
      webhookRepository.findOne.mockResolvedValue(mockWebhookNoSecret);
      const next = jest.fn();

      await middleware.use(mockReq(), {} as any, next);

      expect(next).toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when webhook is not found', async () => {
      webhookRepository.findOne.mockResolvedValue(null);
      const next = jest.fn();

      await expect(middleware.use(mockReq(), {} as any, next)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException when x-signature header is missing and secret is configured', async () => {
      webhookRepository.findOne.mockResolvedValue(mockWebhook);
      const next = jest.fn();

      await expect(middleware.use(mockReq(), {} as any, next)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException when signature is invalid', async () => {
      webhookRepository.findOne.mockResolvedValue(mockWebhook);
      signatureVerifier.extractSignatureData.mockReturnValue({
        ts: '1704908010',
        v1: 'invalid-hash',
      });
      signatureVerifier.buildManifest.mockReturnValue('ts:1704908010;');
      signatureVerifier.verifySignature.mockReturnValue(false);
      const next = jest.fn();

      await expect(
        middleware.use(
          mockReq({
            headers: { 'x-signature': 'ts=1704908010,v1=invalid-hash' },
          }),
          {} as any,
          next,
        ),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should call next() when signature is valid', async () => {
      webhookRepository.findOne.mockResolvedValue(mockWebhook);
      signatureVerifier.extractSignatureData.mockReturnValue({
        ts: '1704908010',
        v1: 'valid-hash',
      });
      signatureVerifier.buildManifest.mockReturnValue('ts:1704908010;');
      signatureVerifier.verifySignature.mockReturnValue(true);
      const next = jest.fn();

      await middleware.use(
        mockReq({ headers: { 'x-signature': 'ts=1704908010,v1=valid-hash' } }),
        {} as any,
        next,
      );

      expect(next).toHaveBeenCalled();
    });

    it('should use test secret key when env=test', async () => {
      webhookRepository.findOne.mockResolvedValue(mockWebhook);
      signatureVerifier.extractSignatureData.mockReturnValue({
        ts: '1704908010',
        v1: 'valid-hash',
      });
      signatureVerifier.buildManifest.mockReturnValue('ts:1704908010;');
      signatureVerifier.verifySignature.mockReturnValue(true);
      const next = jest.fn();

      await middleware.use(
        mockReq({
          query: { env: 'test' },
          headers: { 'x-signature': 'ts=1704908010,v1=valid-hash' },
        }),
        {} as any,
        next,
      );

      expect(signatureVerifier.verifySignature).toHaveBeenCalledWith(
        expect.any(String),
        'test-secret-key',
        'valid-hash',
      );
    });

    it('should use prod secret key when env=prod', async () => {
      webhookRepository.findOne.mockResolvedValue(mockWebhook);
      signatureVerifier.extractSignatureData.mockReturnValue({
        ts: '1704908010',
        v1: 'valid-hash',
      });
      signatureVerifier.buildManifest.mockReturnValue('ts:1704908010;');
      signatureVerifier.verifySignature.mockReturnValue(true);
      const next = jest.fn();

      await middleware.use(
        mockReq({
          query: { env: 'prod' },
          headers: { 'x-signature': 'ts=1704908010,v1=valid-hash' },
        }),
        {} as any,
        next,
      );

      expect(signatureVerifier.verifySignature).toHaveBeenCalledWith(
        expect.any(String),
        'prod-secret-key',
        'valid-hash',
      );
    });

    it('should use prod secret key when live_mode=true and no env param', async () => {
      webhookRepository.findOne.mockResolvedValue(mockWebhook);
      signatureVerifier.extractSignatureData.mockReturnValue({
        ts: '1704908010',
        v1: 'valid-hash',
      });
      signatureVerifier.buildManifest.mockReturnValue('ts:1704908010;');
      signatureVerifier.verifySignature.mockReturnValue(true);
      const next = jest.fn();

      await middleware.use(
        mockReq({
          headers: { 'x-signature': 'ts=1704908010,v1=valid-hash' },
          body: { live_mode: true },
        }),
        {} as any,
        next,
      );

      expect(signatureVerifier.verifySignature).toHaveBeenCalledWith(
        expect.any(String),
        'prod-secret-key',
        'valid-hash',
      );
    });

    it('should pass data.id from query param to manifest builder', async () => {
      webhookRepository.findOne.mockResolvedValue(mockWebhook);
      signatureVerifier.extractSignatureData.mockReturnValue({
        ts: '1704908010',
        v1: 'valid-hash',
      });
      signatureVerifier.buildManifest.mockReturnValue(
        'id:12345;ts:1704908010;',
      );
      signatureVerifier.verifySignature.mockReturnValue(true);
      const next = jest.fn();

      await middleware.use(
        mockReq({
          query: { 'data.id': '12345' },
          headers: { 'x-signature': 'ts=1704908010,v1=valid-hash' },
        }),
        {} as any,
        next,
      );

      expect(signatureVerifier.buildManifest).toHaveBeenCalledWith(
        '12345',
        undefined,
        '1704908010',
      );
    });

    it('should pass x-request-id from header to manifest builder', async () => {
      webhookRepository.findOne.mockResolvedValue(mockWebhook);
      signatureVerifier.extractSignatureData.mockReturnValue({
        ts: '1704908010',
        v1: 'valid-hash',
      });
      signatureVerifier.buildManifest.mockReturnValue(
        'request-id:req-123;ts:1704908010;',
      );
      signatureVerifier.verifySignature.mockReturnValue(true);
      const next = jest.fn();

      await middleware.use(
        mockReq({
          headers: {
            'x-signature': 'ts=1704908010,v1=valid-hash',
            'x-request-id': 'req-123',
          },
        }),
        {} as any,
        next,
      );

      expect(signatureVerifier.buildManifest).toHaveBeenCalledWith(
        undefined,
        'req-123',
        '1704908010',
      );
    });
  });
});
