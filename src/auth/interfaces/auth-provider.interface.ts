export interface AuthProviderUser {
  providerId: string;
  email: string;
  name?: string;
}

export interface AuthProvider {
  validateToken(token: string): Promise<AuthProviderUser>;
}
