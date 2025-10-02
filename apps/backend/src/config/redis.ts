import { createClient, RedisClientType } from 'redis';

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

export const redis: RedisClientType = createClient({
  url: redisUrl,
  socket: {
    reconnectStrategy: (retries) => Math.min(retries * 50, 1000),
  },
});

redis.on('error', (err) => {
  console.error('Redis Client Error:', err);
});

redis.on('connect', () => {
  console.log('Redis Client Connected');
});

redis.on('ready', () => {
  console.log('Redis Client Ready');
});

redis.on('end', () => {
  console.log('Redis Client Disconnected');
});

// Initialize Redis connection
export const initRedis = async (): Promise<void> => {
  try {
    await redis.connect();
    console.log('Redis connected successfully');
  } catch (error) {
    console.error('Failed to connect to Redis:', error);
    throw error;
  }
};

// Cache utility functions
export const cache = {
  get: async (key: string): Promise<string | null> => {
    try {
      return await redis.get(key);
    } catch (error) {
      console.error('Cache get error:', error);
      return null;
    }
  },

  set: async (key: string, value: string, ttl?: number): Promise<boolean> => {
    try {
      if (ttl) {
        await redis.setEx(key, ttl, value);
      } else {
        await redis.set(key, value);
      }
      return true;
    } catch (error) {
      console.error('Cache set error:', error);
      return false;
    }
  },

  del: async (key: string): Promise<boolean> => {
    try {
      await redis.del(key);
      return true;
    } catch (error) {
      console.error('Cache delete error:', error);
      return false;
    }
  },

  exists: async (key: string): Promise<boolean> => {
    try {
      const result = await redis.exists(key);
      return result === 1;
    } catch (error) {
      console.error('Cache exists error:', error);
      return false;
    }
  },

  expire: async (key: string, ttl: number): Promise<boolean> => {
    try {
      await redis.expire(key, ttl);
      return true;
    } catch (error) {
      console.error('Cache expire error:', error);
      return false;
    }
  },

  flush: async (): Promise<boolean> => {
    try {
      await redis.flushAll();
      return true;
    } catch (error) {
      console.error('Cache flush error:', error);
      return false;
    }
  }
};

// Session store for authentication
export const sessionStore = {
  get: async (sessionId: string): Promise<any> => {
    const data = await cache.get(`session:${sessionId}`);
    return data ? JSON.parse(data) : null;
  },

  set: async (sessionId: string, data: any, ttl: number = 3600): Promise<boolean> => {
    return await cache.set(`session:${sessionId}`, JSON.stringify(data), ttl);
  },

  destroy: async (sessionId: string): Promise<boolean> => {
    return await cache.del(`session:${sessionId}`);
  }
};

// Rate limiting store
export const rateLimitStore = {
  increment: async (key: string, ttl: number = 3600): Promise<number> => {
    try {
      const current = await redis.incr(`ratelimit:${key}`);
      if (current === 1) {
        await redis.expire(`ratelimit:${key}`, ttl);
      }
      return current;
    } catch (error) {
      console.error('Rate limit increment error:', error);
      return 0;
    }
  },

  get: async (key: string): Promise<number> => {
    try {
      const value = await redis.get(`ratelimit:${key}`);
      return value ? parseInt(value, 10) : 0;
    } catch (error) {
      console.error('Rate limit get error:', error);
      return 0;
    }
  },

  reset: async (key: string): Promise<boolean> => {
    return await cache.del(`ratelimit:${key}`);
  }
};