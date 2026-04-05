import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as jwt from 'jsonwebtoken';
import jwksClient from 'jwks-rsa';
import {
  AuthProvider,
  AuthProviderUser,
} from '../interfaces/auth-provider.interface';

@Injectable()
export class SupabaseAuthProvider implements AuthProvider {
  private jwks: jwksClient.JwksClient;
  private issuer: string;
  private audience: string;

  constructor(private configService: ConfigService) {
    this.issuer = this.configService.get<string>('AUTH_JWT_ISSUER')!;
    this.audience = this.configService.get<string>('AUTH_JWT_AUDIENCE')!;
    this.jwks = jwksClient({
      jwksUri: `${this.issuer}/auth/v1/.well-known/jwks.json`,
    });
  }

  async validateToken(token: string): Promise<AuthProviderUser> {
    const key = await this.getSigningKey(token);

    try {
      const publicKey = key.getPublicKey();
      const payload = jwt.verify(token, publicKey, {
        algorithms: ['RS256'],
        issuer: this.issuer,
        audience: this.audience,
      }) as jwt.JwtPayload;

      return {
        providerId: payload.sub!,
        email: payload.email!,
        name: payload.user_metadata?.full_name || payload.user_metadata?.name,
      };
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  private async getSigningKey(token: string): Promise<jwksClient.SigningKey> {
    const decoded = jwt.decode(token, { complete: true });
    if (!decoded?.header?.kid) {
      throw new UnauthorizedException('Invalid token: missing key ID');
    }
    return this.jwks.getSigningKey(decoded.header.kid);
  }
}
