import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '@/config';
import { redis } from '@/config/redis';
import db from '@/utils/database';
import { User, UserRole } from '@signedge/shared';
import logger from '@/utils/logger';

export interface AuthenticatedRequest extends Request {
  user?: User;
  organization?: any;
}

export const authenticate = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'No token provided' }
      });
      return;
    }

    const token = authHeader.substring(7);
    
    // Verify JWT token
    const decoded = jwt.verify(token, config.JWT_SECRET) as any;
    
    // Check if token is blacklisted
    const isBlacklisted = await redis.get(`blacklist:${token}`);
    if (isBlacklisted) {
      res.status(401).json({
        success: false,
        error: { code: 'TOKEN_BLACKLISTED', message: 'Token has been revoked' }
      });
      return;
    }

    // Get user from database
    const user = await db('users')
      .select('*')
      .where({ id: decoded.userId, is_active: true })
      .first();

    if (!user) {
      res.status(401).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: 'User not found or inactive' }
      });
      return;
    }

    // Get organization
    const organization = await db('organizations')
      .select('*')
      .where({ id: user.organization_id, is_active: true })
      .first();

    if (!organization) {
      res.status(401).json({
        success: false,
        error: { code: 'ORGANIZATION_NOT_FOUND', message: 'Organization not found or inactive' }
      });
      return;
    }

    // Attach user and organization to request
    req.user = {
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      role: user.role,
      organizationId: user.organization_id,
      isActive: user.is_active,
      lastLoginAt: user.last_login_at,
      createdAt: user.created_at,
      updatedAt: user.updated_at
    };
    
    req.organization = organization;

    next();
  } catch (error) {
    logger.error('Authentication error:', error);
    
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({
        success: false,
        error: { code: 'INVALID_TOKEN', message: 'Invalid token' }
      });
      return;
    }

    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'Authentication failed' }
    });
  }
};

export const authorize = (roles: UserRole[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required' }
      });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Insufficient permissions' }
      });
      return;
    }

    next();
  };
};

// Device API key authentication
export const authenticateDevice = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const apiKey = req.headers['x-api-key'] as string;
    
    if (!apiKey) {
      res.status(401).json({
        success: false,
        error: { code: 'API_KEY_REQUIRED', message: 'API key is required' }
      });
      return;
    }

    // Get device by API key
    const device = await db('devices')
      .select('devices.*', 'organizations.name as org_name')
      .join('organizations', 'devices.organization_id', 'organizations.id')
      .where({ 
        'devices.api_key': apiKey,
        'organizations.is_active': true
      })
      .first();

    if (!device) {
      res.status(401).json({
        success: false,
        error: { code: 'INVALID_API_KEY', message: 'Invalid API key' }
      });
      return;
    }

    // Update last seen timestamp
    await db('devices')
      .where({ id: device.id })
      .update({ last_seen: new Date() });

    // Attach device to request
    req.user = { 
      id: device.id, 
      organizationId: device.organization_id,
      role: UserRole.DEVICE_OPERATOR
    } as any;
    
    req.organization = { id: device.organization_id };

    next();
  } catch (error) {
    logger.error('Device authentication error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'Authentication failed' }
    });
  }
};

export const optionalAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    // Try to authenticate, but don't fail if it doesn't work
    await authenticate(req, res, () => {});
    next();
  } catch (error) {
    // Continue without authentication
    next();
  }
};