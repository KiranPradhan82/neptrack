/**
 * Auth Module Types
 *
 * Only response / internal interfaces live here.
 * Request DTOs (validated by class-validator) are in auth.dto.ts.
 */

export interface AuthResponse {
  user: {
    id: string;
    name: string;
    email: string;
    phone?: string;
    avatar?: string;
    isVerified: boolean;
  };
  tokens: TokenResponse;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}