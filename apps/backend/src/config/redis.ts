import Redis from 'ioredis';

const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB || '0'),
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 3,
  lazyConnect: true,
};

export const redis = new Redis(redisConfig);

export const createRedisConnection = () => new Redis(redisConfig);

// Redis key prefixes
export const REDIS_KEYS = {
  SESSION: 'session:',
  USER: 'user:',
  DEVICE: 'device:',
  PLAYLIST: 'playlist:',
  ASSET: 'asset:',
  ORGANIZATION: 'org:',
  CACHE: 'cache:',
  QUEUE: 'queue:',
  LOCK: 'lock:',
  RATE_LIMIT: 'rate_limit:',
} as const;