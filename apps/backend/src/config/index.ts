import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

export const config = {
  // Server configuration
  port: parseInt(process.env.PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // Database configuration
  database: {
    url: process.env.DATABASE_URL || 'postgresql://signedge:signedge@localhost:5432/signedge',
    ssl: process.env.NODE_ENV === 'production'
  },
  
  // Redis configuration
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379'
  },
  
  // JWT configuration
  jwt: {
    secret: process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d'
  },
  
  // OAuth configuration
  oauth: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
      callbackUrl: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:3001/auth/google/callback'
    }
  },
  
  // File upload configuration
  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '104857600', 10), // 100MB
    allowedMimeTypes: [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'video/mp4',
      'video/webm',
      'video/quicktime',
      'audio/mpeg',
      'audio/wav',
      'audio/ogg',
      'application/pdf'
    ],
    uploadPath: process.env.UPLOAD_PATH || './uploads',
    cdnUrl: process.env.CDN_URL || 'http://localhost:3001/uploads'
  },
  
  // Email configuration
  email: {
    smtp: {
      host: process.env.SMTP_HOST || 'localhost',
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER || '',
        pass: process.env.SMTP_PASS || ''
      }
    },
    from: process.env.EMAIL_FROM || 'noreply@signedge.com'
  },
  
  // WebSocket configuration
  websocket: {
    cors: {
      origin: process.env.WEBSOCKET_CORS_ORIGIN || 'http://localhost:3000',
      credentials: true
    }
  },
  
  // Rate limiting
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15 minutes
    max: parseInt(process.env.RATE_LIMIT_MAX || '100', 10), // limit each IP to 100 requests per windowMs
    standardHeaders: true,
    legacyHeaders: false
  },
  
  // Logging
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    format: process.env.LOG_FORMAT || 'combined'
  },
  
  // Security
  security: {
    bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || '12', 10),
    sessionSecret: process.env.SESSION_SECRET || 'your-session-secret-change-in-production',
    corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000'
  },
  
  // FFmpeg configuration
  ffmpeg: {
    path: process.env.FFMPEG_PATH || 'ffmpeg',
    tempDir: process.env.FFMPEG_TEMP_DIR || './temp',
    outputFormats: {
      video: ['mp4', 'webm'],
      audio: ['mp3', 'ogg'],
      image: ['jpg', 'png', 'webp']
    }
  },
  
  // Device configuration
  device: {
    heartbeatInterval: parseInt(process.env.DEVICE_HEARTBEAT_INTERVAL || '30000', 10), // 30 seconds
    offlineThreshold: parseInt(process.env.DEVICE_OFFLINE_THRESHOLD || '300000', 10), // 5 minutes
    maxCacheSize: parseInt(process.env.DEVICE_MAX_CACHE_SIZE || '1073741824', 10) // 1GB
  },
  
  // Analytics configuration
  analytics: {
    retentionDays: parseInt(process.env.ANALYTICS_RETENTION_DAYS || '90', 10),
    aggregationInterval: parseInt(process.env.ANALYTICS_AGGREGATION_INTERVAL || '3600000', 10) // 1 hour
  }
};

// Validate required environment variables
const requiredEnvVars = [
  'JWT_SECRET',
  'DATABASE_URL'
];

const missingEnvVars = requiredEnvVars.filter(envVar => !process.env[envVar]);

if (missingEnvVars.length > 0 && config.nodeEnv === 'production') {
  console.error('Missing required environment variables:', missingEnvVars);
  process.exit(1);
}

export default config;