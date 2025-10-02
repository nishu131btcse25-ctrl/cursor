import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../config/database';
import { users, organizations, oauthAccounts } from '../models/schema';
import { eq, and } from 'drizzle-orm';
import { generateTokens, verifyRefreshToken, AuthenticatedRequest } from '../middleware/auth';
import { AppError, asyncHandler } from '../middleware/error';
import { LoginInput, CreateUserInput, UserRole } from '@signedge/shared';
import config from '../config';

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password }: LoginInput = req.body;

  // Find user with organization
  const userResult = await db
    .select({
      id: users.id,
      email: users.email,
      passwordHash: users.passwordHash,
      firstName: users.firstName,
      lastName: users.lastName,
      role: users.role,
      organizationId: users.organizationId,
      isActive: users.isActive,
      organization: {
        id: organizations.id,
        name: organizations.name,
        slug: organizations.slug,
        isActive: organizations.isActive
      }
    })
    .from(users)
    .innerJoin(organizations, eq(users.organizationId, organizations.id))
    .where(and(
      eq(users.email, email),
      eq(users.isActive, true),
      eq(organizations.isActive, true)
    ))
    .limit(1);

  if (userResult.length === 0) {
    throw new AppError('Invalid credentials', 401);
  }

  const user = userResult[0];

  // Check password
  if (!user.passwordHash || !await bcrypt.compare(password, user.passwordHash)) {
    throw new AppError('Invalid credentials', 401);
  }

  // Update last login
  await db
    .update(users)
    .set({ lastLoginAt: new Date() })
    .where(eq(users.id, user.id));

  // Generate tokens
  const tokens = generateTokens(user.id);

  res.json({
    success: true,
    data: {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        organizationId: user.organizationId,
        organization: user.organization
      },
      tokens
    }
  });
});

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { email, password, firstName, lastName, organizationName }: CreateUserInput & { password: string; organizationName: string } = req.body;

  // Check if user already exists
  const existingUser = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existingUser.length > 0) {
    throw new AppError('User already exists', 400);
  }

  // Hash password
  const passwordHash = await bcrypt.hash(password, config.security.bcryptRounds);

  // Create organization first
  const [organization] = await db
    .insert(organizations)
    .values({
      name: organizationName,
      slug: organizationName.toLowerCase().replace(/[^a-z0-9]/g, '-'),
      settings: {
        maxDevices: 10,
        maxStorage: 10737418240, // 10GB
        allowedDomains: [],
        features: ['basic']
      }
    })
    .returning();

  // Create user
  const [newUser] = await db
    .insert(users)
    .values({
      email,
      passwordHash,
      firstName,
      lastName,
      role: UserRole.ORG_ADMIN,
      organizationId: organization.id
    })
    .returning();

  // Generate tokens
  const tokens = generateTokens(newUser.id);

  res.status(201).json({
    success: true,
    data: {
      user: {
        id: newUser.id,
        email: newUser.email,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        role: newUser.role,
        organizationId: newUser.organizationId,
        organization: {
          id: organization.id,
          name: organization.name,
          slug: organization.slug
        }
      },
      tokens
    }
  });
});

export const refreshToken = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    throw new AppError('Refresh token required', 400);
  }

  const decoded = verifyRefreshToken(refreshToken);
  if (!decoded) {
    throw new AppError('Invalid refresh token', 401);
  }

  // Verify user still exists and is active
  const userResult = await db
    .select({ id: users.id, isActive: users.isActive })
    .from(users)
    .where(eq(users.id, decoded.userId))
    .limit(1);

  if (userResult.length === 0 || !userResult[0].isActive) {
    throw new AppError('User not found or inactive', 401);
  }

  // Generate new tokens
  const tokens = generateTokens(decoded.userId);

  res.json({
    success: true,
    data: { tokens }
  });
});

export const logout = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  // In a more sophisticated implementation, you would blacklist the token
  // For now, we'll just return success
  res.json({
    success: true,
    message: 'Logged out successfully'
  });
});

export const getProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('User not found', 404);
  }

  res.json({
    success: true,
    data: { user: req.user }
  });
});

export const updateProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('User not found', 404);
  }

  const { firstName, lastName } = req.body;

  const [updatedUser] = await db
    .update(users)
    .set({
      firstName: firstName || req.user.firstName,
      lastName: lastName || req.user.lastName,
      updatedAt: new Date()
    })
    .where(eq(users.id, req.user.id))
    .returning();

  res.json({
    success: true,
    data: {
      user: {
        ...req.user,
        firstName: updatedUser.firstName,
        lastName: updatedUser.lastName
      }
    }
  });
});

export const changePassword = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('User not found', 404);
  }

  const { currentPassword, newPassword } = req.body;

  // Get current password hash
  const userResult = await db
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, req.user.id))
    .limit(1);

  if (userResult.length === 0) {
    throw new AppError('User not found', 404);
  }

  const user = userResult[0];

  // Verify current password
  if (!user.passwordHash || !await bcrypt.compare(currentPassword, user.passwordHash)) {
    throw new AppError('Current password is incorrect', 400);
  }

  // Hash new password
  const newPasswordHash = await bcrypt.hash(newPassword, config.security.bcryptRounds);

  // Update password
  await db
    .update(users)
    .set({
      passwordHash: newPasswordHash,
      updatedAt: new Date()
    })
    .where(eq(users.id, req.user.id));

  res.json({
    success: true,
    message: 'Password changed successfully'
  });
});

// OAuth Google login
export const googleLogin = asyncHandler(async (req: Request, res: Response) => {
  // This would be implemented with Passport.js Google OAuth strategy
  // For now, we'll return a placeholder
  res.json({
    success: false,
    error: 'Google OAuth not implemented yet'
  });
});

export const googleCallback = asyncHandler(async (req: Request, res: Response) => {
  // This would handle the Google OAuth callback
  // For now, we'll return a placeholder
  res.json({
    success: false,
    error: 'Google OAuth callback not implemented yet'
  });
});