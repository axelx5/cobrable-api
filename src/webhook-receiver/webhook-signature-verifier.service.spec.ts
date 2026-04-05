import { Test, TestingModule } from '@nestjs/testing';
import { WebhookSignatureVerifierService } from './webhook-signature-verifier.service';

describe('WebhookSignatureVerifierService', () => {
  let service: WebhookSignatureVerifierService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [WebhookSignatureVerifierService],
    }).compile();

    service = module.get<WebhookSignatureVerifierService>(
      WebhookSignatureVerifierService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('extractSignatureData', () => {
    it('should extract ts and v1 from x-signature header', () => {
      const xSignature = 'ts=1704908010,v1=abc123def456';
      const result = service.extractSignatureData(xSignature);

      expect(result).toEqual({
        ts: '1704908010',
        v1: 'abc123def456',
      });
    });

    it('should extract ts and v1 when order is reversed', () => {
      const xSignature = 'v1=abc123def456,ts=1704908010';
      const result = service.extractSignatureData(xSignature);

      expect(result).toEqual({
        ts: '1704908010',
        v1: 'abc123def456',
      });
    });

    it('should throw error when ts is missing', () => {
      const xSignature = 'v1=abc123def456';

      expect(() => service.extractSignatureData(xSignature)).toThrow(
        'Invalid x-signature header: missing ts or v1',
      );
    });

    it('should throw error when v1 is missing', () => {
      const xSignature = 'ts=1704908010';

      expect(() => service.extractSignatureData(xSignature)).toThrow(
        'Invalid x-signature header: missing ts or v1',
      );
    });
  });

  describe('buildManifest', () => {
    it('should build full manifest with all values', () => {
      const result = service.buildManifest(
        '12345',
        'req-abc-123',
        '1704908010',
      );

      expect(result).toBe('id:12345;request-id:req-abc-123;ts:1704908010;');
    });

    it('should build manifest without data.id when null', () => {
      const result = service.buildManifest(null, 'req-abc-123', '1704908010');

      expect(result).toBe('request-id:req-abc-123;ts:1704908010;');
    });

    it('should build manifest without request-id when null', () => {
      const result = service.buildManifest('12345', null, '1704908010');

      expect(result).toBe('id:12345;ts:1704908010;');
    });

    it('should build manifest with only ts when both dataId and requestId are null', () => {
      const result = service.buildManifest(null, null, '1704908010');

      expect(result).toBe('ts:1704908010;');
    });
  });

  describe('verifySignature', () => {
    it('should return true for valid signature', () => {
      const manifest = 'id:12345;request-id:req-123;ts:1704908010;';
      const secret = 'my-secret-key';
      const crypto = require('crypto');
      const expectedSignature = crypto
        .createHmac('sha256', secret)
        .update(manifest)
        .digest('hex');

      const result = service.verifySignature(
        manifest,
        secret,
        expectedSignature,
      );

      expect(result).toBe(true);
    });

    it('should return false for invalid signature', () => {
      const manifest = 'id:12345;request-id:req-123;ts:1704908010;';
      const secret = 'my-secret-key';
      const wrongSignature = 'invalidhash123';

      const result = service.verifySignature(manifest, secret, wrongSignature);

      expect(result).toBe(false);
    });

    it('should return false for signature computed with wrong secret', () => {
      const manifest = 'id:12345;request-id:req-123;ts:1704908010;';
      const correctSecret = 'correct-secret';
      const wrongSecret = 'wrong-secret';
      const crypto = require('crypto');
      const expectedSignature = crypto
        .createHmac('sha256', correctSecret)
        .update(manifest)
        .digest('hex');

      const result = service.verifySignature(
        manifest,
        wrongSecret,
        expectedSignature,
      );

      expect(result).toBe(false);
    });
  });
});
