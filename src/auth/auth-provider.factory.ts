import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthProvider } from './interfaces/auth-provider.interface';
import { SupabaseAuthProvider } from './providers/supabase-auth.provider';

@Injectable()
export class AuthProviderFactory {
  private providers: Record<string, AuthProvider>;

  constructor(
    private configService: ConfigService,
    supabaseProvider: SupabaseAuthProvider,
  ) {
    this.providers = {
      supabase: supabaseProvider,
    };
  }

  getProvider(): AuthProvider {
    const providerName = this.configService.get<string>(
      'AUTH_PROVIDER',
      'supabase',
    );
    const provider = this.providers[providerName];
    if (!provider) {
      throw new Error(`Unknown auth provider: ${providerName}`);
    }
    return provider;
  }
}
