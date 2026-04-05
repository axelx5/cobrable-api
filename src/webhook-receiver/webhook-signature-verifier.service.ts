import { Injectable } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';

@Injectable()
export class WebhookSignatureVerifierService {
  extractSignatureData(xSignature: string): { ts: string; v1: string } {
    const parts = xSignature.split(',');

    let ts: string | null = null;
    let v1: string | null = null;

    for (const part of parts) {
      const [key, value] = part.split('=');
      if (key === 'ts') {
        ts = value;
      } else if (key === 'v1') {
        v1 = value;
      }
    }

    if (!ts || !v1) {
      throw new Error('Invalid x-signature header: missing ts or v1');
    }

    return { ts, v1 };
  }

  buildManifest(
    dataId: string | null,
    requestId: string | null,
    ts: string,
  ): string {
    const parts: string[] = [];

    if (dataId) {
      parts.push(`id:${dataId}`);
    }
    if (requestId) {
      parts.push(`request-id:${requestId}`);
    }
    parts.push(`ts:${ts}`);

    return parts.join(';') + ';';
  }

  verifySignature(
    manifest: string,
    secret: string,
    expectedSignature: string,
  ): boolean {
    const computedHash = createHmac('sha256', secret)
      .update(manifest)
      .digest('hex');

    const computedBuffer = Buffer.from(computedHash);
    const expectedBuffer = Buffer.from(expectedSignature);

    if (computedBuffer.length !== expectedBuffer.length) {
      return false;
    }

    return timingSafeEqual(computedBuffer, expectedBuffer);
  }
}
