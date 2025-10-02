import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { config } from '@/config';
import { redis, REDIS_KEYS } from '@/config/redis';
import db from '@/utils/database';
import { User, UserRole } from '@signedge/shared';
import { CustomError } from '@/middleware/errorHandler';
import logger from '@/utils/logger';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  organizationId?: string;
  role?: UserRole;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface DecodedToken {
  userId: string;
  organizationId: string;
  role: UserRole;
  iat: number;
  exp: number;
}

export class AuthService {
  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, config.BCRYPT_ROUNDS);
  }

  async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  generateTokens(user: User): TokenPair {
    const payload = {
      userId: user.id,
      organizationId: user.organizationId,
      role: user.role,
    };

    const accessToken = jwt.sign(payload, config.JWT_SECRET, {
      expiresIn: config.JWT_EXPIRES_IN,
    });

    const refreshToken = jwt.sign(payload, config.JWT_REFRESH_SECRET, {
      expiresIn: config.JWT_REFRESH_EXPIRES_IN,
    });

    return { accessToken, refreshToken };
  }

  async verifyToken(token: string, isRefreshToken: boolean = false): Promise<DecodedToken> {
    try {
      const secret = isRefreshToken ? config.JWT_REFRESH_SECRET : config.JWT_SECRET;
      return jwt.verify(token, secret) as DecodedToken;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new CustomError('Token expired', 401, 'TOKEN_EXPIRED');
      }
      throw new CustomError('Invalid token', 401, 'INVALID_TOKEN');
    }
  }

  async login(credentials: LoginCredentials): Promise<{ user: User; tokens: TokenPair }> {
    const { email, password } = credentials;

    // Find user by email
    const userRecord = await db('users')
      .select('*')
      .where({ email: email.toLowerCase(), is_active: true })
      .first();

    if (!userRecord || !userRecord.password_hash) {
      throw new CustomError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
    }

    // Check password
    const isPasswordValid = await this.comparePassword(password, userRecord.password_hash);
    if (!isPasswordValid) {
      throw new CustomError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
    }

    // Check if organization is active
    const organization = await db('organizations')
      .select('*')
      .where({ id: userRecord.organization_id, is_active: true })
      .first();

    if (!organization) {
      throw new CustomError('Organization is inactive', 401, 'ORGANIZATION_INACTIVE');
    }

    // Update last login
    await db('users')
      .where({ id: userRecord.id })
      .update({ last_login_at: new Date() });

    const user: User = {
      id: userRecord.id,
      email: userRecord.email,
      firstName: userRecord.first_name,
      lastName: userRecord.last_name,
      role: userRecord.role,
      organizationId: userRecord.organization_id,
      isActive: userRecord.is_active,
      lastLoginAt: new Date(),
      createdAt: userRecord.created_at,
      updatedAt: userRecord.updated_at,
    };

    const tokens = this.generateTokens(user);

    // Store refresh token in Redis
    await redis.setex(
      `${REDIS_KEYS.SESSION}${user.id}:${tokens.refreshToken}`,
      30 * 24 * 60 * 60, // 30 days
      JSON.stringify({ userId: user.id, organizationId: user.organizationId })
    );

    logger.info(`User logged in: ${user.email}`);

    return { user, tokens };
  }

  async register(data: RegisterData): Promise<{ user: User; tokens: TokenPair }> {
    const { email, password, firstName, lastName, organizationId, role = UserRole.VIEWER } = data;

    // Check if user already exists
    const existingUser = await db('users')
      .select('id')
      .where({ email: email.toLowerCase() })
      .first();

    if (existingUser) {
      throw new CustomError('User already exists', 409, 'USER_EXISTS');
    }

    // If no organizationId provided, create a new organization for super admin
    let orgId = organizationId;
    if (!orgId && role === UserRole.SUPER_ADMIN) {
      const orgSlug = email.split('@')[0].replace(/[^a-z0-9]/gi, '-').toLowerCase();
      
      const [newOrg] = await db('organizations')
        .insert({
          name: `${firstName} ${lastName}'s Organization`,
          slug: orgSlug,
          settings: {
            maxDevices: 10,
            maxStorage: 1024 * 1024 * 1024, // 1GB
            allowedDomains: [],
            brandingConfig: {
              primaryColor: '#007bff',
              secondaryColor: '#6c757d',
              fontFamily: 'Inter, sans-serif',
            },
          },
          subscription: 'free',
        })
        .returning('id');

      orgId = newOrg.id;
    }

    if (!orgId) {
      throw new CustomError('Organization ID is required', 400, 'ORGANIZATION_REQUIRED');
    }

    // Verify organization exists and is active
    const organization = await db('organizations')
      .select('*')
      .where({ id: orgId, is_active: true })
      .first();

    if (!organization) {
      throw new CustomError('Invalid organization', 400, 'INVALID_ORGANIZATION');
    }

    // Hash password
    const passwordHash = await this.hashPassword(password);

    // Create user
    const [userRecord] = await db('users')
      .insert({
        email: email.toLowerCase(),
        password_hash: passwordHash,
        first_name: firstName,
        last_name: lastName,
        role,
        organization_id: orgId,
        is_active: true,
        email_verified: false,
      })
      .returning('*');

    const user: User = {
      id: userRecord.id,
      email: userRecord.email,
      firstName: userRecord.first_name,
      lastName: userRecord.last_name,
      role: userRecord.role,
      organizationId: userRecord.organization_id,
      isActive: userRecord.is_active,
      createdAt: userRecord.created_at,
      updatedAt: userRecord.updated_at,
    };

    const tokens = this.generateTokens(user);

    // Store refresh token in Redis
    await redis.setex(
      `${REDIS_KEYS.SESSION}${user.id}:${tokens.refreshToken}`,
      30 * 24 * 60 * 60, // 30 days
      JSON.stringify({ userId: user.id, organizationId: user.organizationId })
    );

    logger.info(`User registered: ${user.email}`);

    return { user, tokens };
  }

  async refreshToken(refreshToken: string): Promise<TokenPair> {
    // Verify refresh token
    const decoded = await this.verifyToken(refreshToken, true);

    // Check if refresh token exists in Redis
    const sessionKey = `${REDIS_KEYS.SESSION}${decoded.userId}:${refreshToken}`;
    const sessionData = await redis.get(sessionKey);

    if (!sessionData) {
      throw new CustomError('Invalid refresh token', 401, 'INVALID_REFRESH_TOKEN');
    }

    // Get user
    const userRecord = await db('users')
      .select('*')
      .where({ id: decoded.userId, is_active: true })
      .first();

    if (!userRecord) {
      throw new CustomError('User not found', 401, 'USER_NOT_FOUND');
    }

    const user: User = {
      id: userRecord.id,
      email: userRecord.email,
      firstName: userRecord.first_name,
      lastName: userRecord.last_name,
      role: userRecord.role,
      organizationId: userRecord.organization_id,
      isActive: userRecord.is_active,
      lastLoginAt: userRecord.last_login_at,
      createdAt: userRecord.created_at,
      updatedAt: userRecord.updated_at,
    };

    // Generate new tokens
    const tokens = this.generateTokens(user);

    // Remove old refresh token and store new one
    await redis.del(sessionKey);
    await redis.setex(
      `${REDIS_KEYS.SESSION}${user.id}:${tokens.refreshToken}`,
      30 * 24 * 60 * 60, // 30 days
      JSON.stringify({ userId: user.id, organizationId: user.organizationId })
    );

    return tokens;
  }

  async logout(userId: string, refreshToken?: string): Promise<void> {
    if (refreshToken) {
      // Remove specific refresh token
      const sessionKey = `${REDIS_KEYS.SESSION}${userId}:${refreshToken}`;
      await redis.del(sessionKey);
    } else {
      // Remove all sessions for user
      const pattern = `${REDIS_KEYS.SESSION}${userId}:*`;
      const keys = await redis.keys(pattern);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    }

    logger.info(`User logged out: ${userId}`);
  }

  async blacklistToken(token: string): Promise<void> {
    try {
      const decoded = jwt.decode(token) as any;
      if (decoded && decoded.exp) {
        const ttl = decoded.exp - Math.floor(Date.now() / 1000);
        if (ttl > 0) {
          await redis.setex(`blacklist:${token}`, ttl, '1');
        }
      }
    } catch (error) {
      logger.error('Error blacklisting token:', error);
    }
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    // Get user
    const userRecord = await db('users')
      .select('password_hash')
      .where({ id: userId })
      .first();

    if (!userRecord || !userRecord.password_hash) {
      throw new CustomError('User not found', 404, 'USER_NOT_FOUND');
    }

    // Verify current password
    const isCurrentPasswordValid = await this.comparePassword(currentPassword, userRecord.password_hash);
    if (!isCurrentPasswordValid) {
      throw new CustomError('Current password is incorrect', 400, 'INVALID_CURRENT_PASSWORD');
    }

    // Hash new password
    const newPasswordHash = await this.hashPassword(newPassword);

    // Update password
    await db('users')
      .where({ id: userId })
      .update({ 
        password_hash: newPasswordHash,
        updated_at: new Date()
      });

    // Invalidate all sessions for user
    await this.logout(userId);

    logger.info(`Password changed for user: ${userId}`);
  }
}

export const authService = new AuthService();