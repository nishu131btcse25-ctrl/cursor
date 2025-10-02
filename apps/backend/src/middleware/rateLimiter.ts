import rateLimit from 'express-rate-limit';
import { Request, Response } from 'express';
import { redis } from '@/config/redis';
import { config } from '@/config';
import logger from '@/utils/logger';

// Redis store for rate limiting
class RedisStore {
  private prefix: string;
  private resetTime: number;

  constructor(prefix: string = 'rl:', resetTime: number = 60000) {
    this.prefix = prefix;
    this.resetTime = resetTime;
  }

  async increment(key: string): Promise<{ totalHits: number; timeToExpire?: number }> {
    const redisKey = `${this.prefix}${key}`;
    
    try {
      const multi = redis.multi();
      multi.incr(redisKey);
      multi.expire(redisKey, Math.ceil(this.resetTime / 1000));
      
      const results = await multi.exec();
      const totalHits = results?.[0]?.[1] as number || 0;
      
      return { totalHits };
    } catch (error) {
      logger.error('Redis rate limit error:', error);
      // Fallback to allowing request if Redis fails
      return { totalHits: 0 };
    }
  }

  async decrement(key: string): Promise<void> {
    const redisKey = `${this.prefix}${key}`;
    
    try {
      await redis.decr(redisKey);
    } catch (error) {
      logger.error('Redis rate limit decrement error:', error);
    }
  }

  async resetKey(key: string): Promise<void> {
    const redisKey = `${this.prefix}${key}`;
    
    try {
      await redis.del(redisKey);
    } catch (error) {
      logger.error('Redis rate limit reset error:', error);
    }
  }
}

// General API rate limiter
export const apiLimiter = rateLimit({
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  max: config.RATE_LIMIT_MAX_REQUESTS,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests, please try again later',
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore('api:', config.RATE_LIMIT_WINDOW_MS) as any,
  keyGenerator: (req: Request): string => {
    const user = (req as any).user;
    if (user) {
      return `user:${user.id}`;
    }
    return req.ip || 'unknown';
  },
});

// Strict rate limiter for authentication endpoints
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per window
  message: {
    success: false,
    error: {
      code: 'AUTH_RATE_LIMIT_EXCEEDED',
      message: 'Too many authentication attempts, please try again later',
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore('auth:', 15 * 60 * 1000) as any,
  keyGenerator: (req: Request): string => {
    return req.ip || 'unknown';
  },
});

// Upload rate limiter
export const uploadLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // 10 uploads per minute
  message: {
    success: false,
    error: {
      code: 'UPLOAD_RATE_LIMIT_EXCEEDED',
      message: 'Too many uploads, please try again later',
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore('upload:', 60 * 1000) as any,
  keyGenerator: (req: Request): string => {
    const user = (req as any).user;
    return user ? `user:${user.id}` : req.ip || 'unknown';
  },
});

// Device API rate limiter (more lenient)
export const deviceLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // 100 requests per minute
  message: {
    success: false,
    error: {
      code: 'DEVICE_RATE_LIMIT_EXCEEDED',
      message: 'Too many requests from device, please try again later',
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore('device:', 60 * 1000) as any,
  keyGenerator: (req: Request): string => {
    const apiKey = req.headers['x-api-key'] as string;
    return apiKey ? `device:${apiKey}` : req.ip || 'unknown';
  },
});

// Create custom rate limiter
export const createRateLimiter = (options: {
  windowMs: number;
  max: number;
  message?: string;
  keyGenerator?: (req: Request) => string;
}) => {
  return rateLimit({
    windowMs: options.windowMs,
    max: options.max,
    message: {
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: options.message || 'Too many requests, please try again later',
      },
    },
    standardHeaders: true,
    legacyHeaders: false,
    store: new RedisStore('custom:', options.windowMs) as any,
    keyGenerator: options.keyGenerator || ((req: Request) => req.ip || 'unknown'),
  });
};