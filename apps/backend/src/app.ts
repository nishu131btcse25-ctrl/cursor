import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import { config } from '@/config';
import { errorHandler, notFoundHandler } from '@/middleware/errorHandler';
import { apiLimiter } from '@/middleware/rateLimiter';
import { loggerStream } from '@/utils/logger';
import swaggerUi from 'swagger-ui-express';
import swaggerSpec from '@/config/swagger';

// Import routes
import authRoutes from '@/routes/auth';
import userRoutes from '@/routes/users';
import organizationRoutes from '@/routes/organizations';
import assetRoutes from '@/routes/assets';
import templateRoutes from '@/routes/templates';
import playlistRoutes from '@/routes/playlists';
import deviceRoutes from '@/routes/devices';
import analyticsRoutes from '@/routes/analytics';
import healthRoutes from '@/routes/health';

const app = express();

// Trust proxy (for rate limiting and IP detection)
app.set('trust proxy', 1);

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

// CORS configuration
app.use(cors({
  origin: (origin, callback) => {
    const allowedOrigins = config.CORS_ORIGIN.split(',').map(o => o.trim());
    
    // Allow requests with no origin (mobile apps, etc.)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
      return callback(null, true);
    }
    
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key'],
}));

// Compression
app.use(compression());

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging
app.use(morgan('combined', { stream: loggerStream }));

// Rate limiting
app.use('/api', apiLimiter);

// Health check (before rate limiting)
app.use('/health', healthRoutes);

// API Documentation
if (config.ENABLE_SWAGGER) {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    explorer: true,
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'SignEdge API Documentation',
  }));
}

// API Routes
const apiRouter = express.Router();

apiRouter.use('/auth', authRoutes);
apiRouter.use('/users', userRoutes);
apiRouter.use('/organizations', organizationRoutes);
apiRouter.use('/assets', assetRoutes);
apiRouter.use('/templates', templateRoutes);
apiRouter.use('/playlists', playlistRoutes);
apiRouter.use('/devices', deviceRoutes);
apiRouter.use('/analytics', analyticsRoutes);

app.use(config.API_PREFIX, apiRouter);

// Static file serving for uploads
app.use('/uploads', express.static(config.UPLOAD_PATH, {
  maxAge: '1d',
  etag: true,
}));

// 404 handler
app.use(notFoundHandler);

// Error handler
app.use(errorHandler);

export default app;