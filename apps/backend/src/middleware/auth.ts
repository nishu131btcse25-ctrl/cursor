import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../config/database';
import { users, organizations } from '../models/schema';
import { eq, and } from 'drizzle-orm';
import { UserRole, hasPermission } from '@signedge/shared';
import config from '../config';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: UserRole;
    organizationId: string;
    organization?: {
      id: string;
      name: string;
      slug: string;
    };
  };
}

export const authenticate = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ success: false, error: 'No token provided' });
      return;
    }

    const token = authHeader.substring(7);
    
    try {
      const decoded = jwt.verify(token, config.jwt.secret) as any;
      
      // Fetch user with organization details
      const userResult = await db
        .select({
          id: users.id,
          email: users.email,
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
          eq(users.id, decoded.userId),
          eq(users.isActive, true),
          eq(organizations.isActive, true)
        ))
        .limit(1);

      if (userResult.length === 0) {
        res.status(401).json({ success: false, error: 'Invalid token or user not found' });
        return;
      }

      const user = userResult[0];
      req.user = {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role as UserRole,
        organizationId: user.organizationId,
        organization: user.organization
      };

      next();
    } catch (jwtError) {
      res.status(401).json({ success: false, error: 'Invalid token' });
      return;
    }
  } catch (error) {
    console.error('Authentication error:', error);
    res.status(500).json({ success: false, error: 'Authentication failed' });
    return;
  }
};

export const authorize = (resource: string, action: string) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    if (!hasPermission(req.user.role, resource, action)) {
      res.status(403).json({ 
        success: false, 
        error: 'Insufficient permissions',
        required: { resource, action },
        userRole: req.user.role
      });
      return;
    }

    next();
  };
};

export const requireRole = (roles: UserRole | UserRole[]) => {
  const allowedRoles = Array.isArray(roles) ? roles : [roles];
  
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ 
        success: false, 
        error: 'Insufficient role permissions',
        required: allowedRoles,
        userRole: req.user.role
      });
      return;
    }

    next();
  };
};

export const requireSameOrganization = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    res.status(401).json({ success: false, error: 'Authentication required' });
    return;
  }

  // Super admins can access any organization
  if (req.user.role === UserRole.SUPER_ADMIN) {
    next();
    return;
  }

  // Extract organization ID from request (params, body, or query)
  const requestOrgId = req.params.organizationId || 
                      req.body.organizationId || 
                      req.query.organizationId;

  if (requestOrgId && requestOrgId !== req.user.organizationId) {
    res.status(403).json({ 
      success: false, 
      error: 'Access denied to different organization' 
    });
    return;
  }

  next();
};

export const optionalAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next();
    return;
  }

  try {
    await authenticate(req, res, next);
  } catch (error) {
    // If authentication fails, continue without user context
    next();
  }
};

export const generateTokens = (userId: string): { accessToken: string; refreshToken: string } => {
  const accessToken = jwt.sign(
    { userId, type: 'access' },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  );

  const refreshToken = jwt.sign(
    { userId, type: 'refresh' },
    config.jwt.secret,
    { expiresIn: config.jwt.refreshExpiresIn }
  );

  return { accessToken, refreshToken };
};

export const verifyRefreshToken = (token: string): { userId: string } | null => {
  try {
    const decoded = jwt.verify(token, config.jwt.secret) as any;
    if (decoded.type !== 'refresh') {
      return null;
    }
    return { userId: decoded.userId };
  } catch (error) {
    return null;
  }
};