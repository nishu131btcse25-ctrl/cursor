import rateLimit from 'express-rate-limit';
import { rateLimitStore } from '../config/redis';
import config from '../config';

// Create a custom store using Redis
const redisStore = {
  incr: async (key: string): Promise<{ totalHits: number; resetTime?: Date }> => {
    const hits = await rateLimitStore.increment(key, Math.ceil(config.rateLimit.windowMs / 1000));
    return {
      totalHits: hits,
      resetTime: new Date(Date.now() + config.rateLimit.windowMs)
    };
  },
  decrement: async (key: string): Promise<void> => {
    // Not implemented for Redis store
  },
  resetKey: async (key: string): Promise<void> => {
    await rateLimitStore.reset(key);
  },
  resetAll: async (): Promise<void> => {
    // Not implemented for Redis store
  }
};

// General rate limiter
export const generalRateLimit = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  standardHeaders: config.rateLimit.standardHeaders,
  legacyHeaders: config.rateLimit.legacyHeaders,
  message: {
    success: false,
    error: 'Too many requests, please try again later'
  },
  // Use Redis store if available, otherwise use default memory store
  store: process.env.REDIS_URL ? redisStore as any : undefined
});

// Strict rate limiter for authentication endpoints
export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many authentication attempts, please try again later'
  },
  store: process.env.REDIS_URL ? redisStore as any : undefined
});

// Upload rate limiter
export const uploadRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // 10 uploads per minute
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many upload requests, please try again later'
  },
  store: process.env.REDIS_URL ? redisStore as any : undefined
});

// API rate limiter for external integrations
export const apiRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // 100 requests per minute
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'API rate limit exceeded, please try again later'
  },
  store: process.env.REDIS_URL ? redisStore as any : undefined,
  keyGenerator: (req) => {
    // Use API key or IP address for rate limiting
    const apiKey = req.headers['x-api-key'] as string;
    return apiKey || req.ip;
  }
});