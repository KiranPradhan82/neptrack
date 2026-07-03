import { Injectable, Inject, UnauthorizedException, ConflictException, BadRequestException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { DRIZZLE, REDIS } from '../../database';
import { users, refreshTokens, passwordResetTokens } from '../../database/schema';
import { eq, and } from 'drizzle-orm';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import * as nodemailer from 'nodemailer';
import type { AuthResponse, TokenResponse } from './auth.types';
import type {
  RegisterDto,
  LoginDto,
  BiometricLoginDto,
  UpdateProfileDto,
} from './auth.dto';
import type { User } from '../../database/schema';

const now = () => Math.floor(Date.now() / 1000);

function parseDurationToSeconds(duration: string): number {
  const match = duration.match(/^(\d+)(ms|s|m|h|d)$/);
  if (!match) return 900; // default 15m in seconds
  const num = parseInt(match[1], 10);
  const unit = match[2];
  switch (unit) {
    case 'ms': return Math.floor(num / 1000);
    case 's': return num;
    case 'm': return num * 60;
    case 'h': return num * 3600;
    case 'd': return num * 86400;
    default: return 900;
  }
}

function sanitizeUser(user: any): AuthResponse['user'] {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone ?? undefined,
    avatar: user.avatar ?? undefined,
    isVerified: user.isVerified ?? false,
  };
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @Inject(DRIZZLE) private readonly db: any,
    @Inject(REDIS) private readonly redis: any,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  // ─────────────────────────────────────────────
  // Register
  // ─────────────────────────────────────────────
  async register(dto: RegisterDto): Promise<AuthResponse> {
    // Check if email already exists
    const [existing] = await this.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, dto.email))
      .limit(1);

    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    // Create user
    const [user] = await this.db
      .insert(users)
      .values({
        email: dto.email,
        password: hashedPassword,
        name: dto.name,
      })
      .returning();

    // Generate tokens
    const tokens = await this.generateTokens(user);

    // Store refresh token
    await this.storeRefreshToken(user.id, tokens.refreshToken);

    // Cache user in Redis
    await this.cacheUser(user.id, user);

    return { user: sanitizeUser(user), tokens };
  }

  // ─────────────────────────────────────────────
  // Login
  // ─────────────────────────────────────────────
  async login(dto: LoginDto): Promise<AuthResponse> {
    // Find user by email
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, dto.email))
      .limit(1);

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Account is deactivated. Please contact support.');
    }

    // Compare password
    const isPasswordValid = await bcrypt.compare(dto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Generate tokens
    const tokens = await this.generateTokens(user);

    // Store refresh token
    await this.storeRefreshToken(user.id, tokens.refreshToken);

    // Cache user in Redis
    await this.cacheUser(user.id, user);

    return { user: sanitizeUser(user), tokens };
  }

  // ─────────────────────────────────────────────
  // Biometric Login
  // ─────────────────────────────────────────────
  async loginWithBiometric(dto: BiometricLoginDto): Promise<AuthResponse> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.biometricKey, dto.biometricKey))
      .limit(1);

    if (!user) {
      throw new UnauthorizedException('No account found for this biometric key');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Account is deactivated. Please contact support.');
    }

    const tokens = await this.generateTokens(user);
    await this.storeRefreshToken(user.id, tokens.refreshToken);
    await this.cacheUser(user.id, user);

    return { user: sanitizeUser(user), tokens };
  }

  // ─────────────────────────────────────────────
  // Refresh Token
  // ─────────────────────────────────────────────
  async refreshToken(refreshTokenStr: string): Promise<TokenResponse> {
    // Find the refresh token in the database
    const [stored] = await this.db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.token, refreshTokenStr))
      .limit(1);

    if (!stored) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (stored.isRevoked) {
      throw new UnauthorizedException('Refresh token has been revoked');
    }

    const currentTime = now();
    if (stored.expiresAt && stored.expiresAt.getTime() / 1000 < currentTime) {
      throw new UnauthorizedException('Refresh token has expired');
    }

    // Verify the JWT itself
    let payload: any;
    try {
      const refreshSecret = this.config.get<string>('jwt.refreshSecret');
      payload = await this.jwtService.verifyAsync(refreshTokenStr, {
        secret: refreshSecret,
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // Find the user
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, payload.sub))
      .limit(1);

    if (!user || !user.isActive) {
      throw new UnauthorizedException('User not found or inactive');
    }

    // Rotate: revoke old token, generate new pair
    await this.db
      .update(refreshTokens)
      .set({ isRevoked: true })
      .where(eq(refreshTokens.id, stored.id));

    const tokens = await this.generateTokens(user);
    await this.storeRefreshToken(user.id, tokens.refreshToken);
    await this.cacheUser(user.id, user);

    return tokens;
  }

  // ─────────────────────────────────────────────
  // Logout
  // ─────────────────────────────────────────────
  async logout(userId: string, refreshTokenStr?: string): Promise<void> {
    if (refreshTokenStr) {
      // Revoke the specific refresh token
      await this.db
        .update(refreshTokens)
        .set({ isRevoked: true })
        .where(
          and(
            eq(refreshTokens.token, refreshTokenStr),
            eq(refreshTokens.userId, userId),
          ),
        );
    }

    // Remove user from Redis cache
    try {
      await this.redis.del(`user:${userId}`);
    } catch {
      // Redis failure should not block logout
    }
  }

  async revokeAllTokens(userId: string): Promise<void> {
    await this.db
      .update(refreshTokens)
      .set({ isRevoked: true })
      .where(eq(refreshTokens.userId, userId));

    try {
      await this.redis.del(`user:${userId}`);
    } catch {
      // Redis failure should not block logout
    }
  }

  // ─────────────────────────────────────────────
  // Forgot Password
  // ─────────────────────────────────────────────
  async forgotPassword(email: string): Promise<void> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!user) {
      // Don't reveal whether email exists for security
      return;
    }

    // Generate a random reset token
    const resetToken = crypto.randomBytes(32).toString('hex');

    // Store in password_reset_tokens with 1-hour expiry
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await this.db.insert(passwordResetTokens).values({
      userId: user.id,
      token: resetToken,
      expiresAt,
    });

    // Send reset email (fire-and-forget with error logging)
    this.sendPasswordResetEmail(email, resetToken).catch((err) => {
      this.logger.error(`Failed to send password reset email to ${email}: ${err.message}`, err.stack);
    });
  }

  // ─────────────────────────────────────────────
  // Reset Password
  // ─────────────────────────────────────────────
  async resetPassword(token: string, newPassword: string): Promise<void> {
    const [resetEntry] = await this.db
      .select()
      .from(passwordResetTokens)
      .where(eq(passwordResetTokens.token, token))
      .limit(1);

    if (!resetEntry) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    if (resetEntry.isUsed) {
      throw new BadRequestException('This reset token has already been used');
    }

    const currentTime = new Date();
    if (resetEntry.expiresAt < currentTime) {
      throw new BadRequestException('Reset token has expired');
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update user's password
    await this.db
      .update(users)
      .set({
        password: hashedPassword,
        updatedAt: new Date(),
      })
      .where(eq(users.id, resetEntry.userId));

    // Mark token as used
    await this.db
      .update(passwordResetTokens)
      .set({ isUsed: true })
      .where(eq(passwordResetTokens.id, resetEntry.id));

    // Revoke all refresh tokens for this user (force re-login)
    await this.revokeAllTokens(resetEntry.userId);

    // Invalidate Redis cache
    try {
      await this.redis.del(`user:${resetEntry.userId}`);
    } catch {
      // Redis failure should not block password reset
    }
  }

  // ─────────────────────────────────────────────
  // Verify Email (placeholder for future)
  // ─────────────────────────────────────────────
  async verifyEmail(token: string): Promise<void> {
    // TODO: Implement email verification when email service is set up
    throw new BadRequestException('Email verification is not yet implemented');
  }

  // ─────────────────────────────────────────────
  // Get Profile
  // ─────────────────────────────────────────────
  async getProfile(userId: string): Promise<AuthResponse['user']> {
    const cached = await this.getCachedUser(userId);
    if (cached) {
      return sanitizeUser(cached);
    }

    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    await this.cacheUser(user.id, user);
    return sanitizeUser(user);
  }

  // ─────────────────────────────────────────────
  // Update Profile
  // ─────────────────────────────────────────────
  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<AuthResponse['user']> {
    const updateData: any = { updatedAt: new Date() };

    if (dto.name !== undefined) updateData.name = dto.name;
    if (dto.phone !== undefined) updateData.phone = dto.phone;
    if (dto.avatar !== undefined) updateData.avatar = dto.avatar;

    const [updated] = await this.db
      .update(users)
      .set(updateData)
      .where(eq(users.id, userId))
      .returning();

    if (!updated) {
      throw new BadRequestException('Failed to update profile');
    }

    // Update Redis cache
    await this.cacheUser(updated.id, updated);

    return sanitizeUser(updated);
  }

  // ─────────────────────────────────────────────
  // Validate User (used by JwtStrategy as alternative)
  // ─────────────────────────────────────────────
  async validateUser(userId: string): Promise<User> {
    const cached = await this.getCachedUser(userId);
    if (cached) return cached;

    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('User account is deactivated');
    }

    await this.cacheUser(user.id, user);
    return user;
  }

  // ─────────────────────────────────────────────
  // Private Helpers
  // ─────────────────────────────────────────────

  private async generateTokens(user: any): Promise<TokenResponse> {
    const accessExpiry = this.config.get<string>('jwt.accessExpiry', '15m');
    const refreshExpiry = this.config.get<string>('jwt.refreshExpiry', '7d');
    const refreshSecret = this.config.get<string>('jwt.refreshSecret');

    const payload = { sub: user.id, email: user.email, role: user.role };

    const accessToken = this.jwtService.sign(payload, {
      expiresIn: accessExpiry,
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: refreshSecret,
      expiresIn: refreshExpiry,
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: parseDurationToSeconds(accessExpiry),
    };
  }

  private async storeRefreshToken(userId: string, token: string): Promise<void> {
    const refreshExpiry = this.config.get<string>('jwt.refreshExpiry', '7d');
    const expiresInSeconds = parseDurationToSeconds(refreshExpiry);
    const expiresAt = new Date(Date.now() + expiresInSeconds * 1000);

    await this.db.insert(refreshTokens).values({
      userId,
      token,
      expiresAt,
    });
  }

  private async cacheUser(userId: string, user: any): Promise<void> {
    try {
      await this.redis.set(`user:${userId}`, JSON.stringify({
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        avatar: user.avatar,
        isVerified: user.isVerified,
        role: user.role,
        isActive: user.isActive,
      }), {
        ex: parseDurationToSeconds(this.config.get<string>('jwt.accessExpiry', '15m')),
      });
    } catch {
      // Redis caching should never fail the request
    }
  }

  private async getCachedUser(userId: string): Promise<any | null> {
    try {
      const cached = await this.redis.get(`user:${userId}`);
      if (cached) {
        return typeof cached === 'string' ? JSON.parse(cached) : cached;
      }
    } catch {
      // Cache miss — fall through to DB
    }
    return null;
  }

  private async sendPasswordResetEmail(email: string, token: string): Promise<void> {
    const transporter = nodemailer.createTransport({
      host: this.config.get('mail.host'),
      port: this.config.get('mail.port'),
      auth: {
        user: this.config.get('mail.user'),
        pass: this.config.get('mail.password'),
      },
    });

    const resetUrl = `${this.config.get('frontendUrl')}/reset-password?token=${token}`;

    await transporter.sendMail({
      from: this.config.get('mail.from'),
      to: email,
      subject: 'Neptrack - Password Reset',
      html: `<h2>Password Reset</h2><p>Click <a href="${resetUrl}">here</a> to reset your password. This link expires in 1 hour.</p>`,
    });
  }
}