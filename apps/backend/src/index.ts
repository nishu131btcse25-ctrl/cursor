import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import { createServer } from 'http';
import path from 'path';

// Import configurations
import config from './config';
import { testConnection } from './config/database';
import { initRedis } from './config/redis';

// Import middleware
import { errorHandler, notFoundHandler } from './middleware/error';
import { generalRateLimit } from './middleware/rateLimit';

// Import routes
import routes from './routes';

// Import services
import { WebSocketService, websocketService } from './services/websocket';

// Create Express app
const app = express();
const server = createServer(app);

// Initialize WebSocket service
const wsService = new WebSocketService(server);

// Global middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(cors({
  origin: config.security.corsOrigin,
  credentials: true
}));
app.use(compression());
app.use(morgan(config.logging.format));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
app.use(generalRateLimit);

// Serve static files (uploads)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// API routes
app.use('/api/v1', routes);

// Swagger documentation (in development)
if (config.nodeEnv === 'development') {
  const swaggerJsdoc = require('swagger-jsdoc');
  const swaggerUi = require('swagger-ui-express');

  const swaggerOptions = {
    definition: {
      openapi: '3.0.0',
      info: {
        title: 'SignEdge API',
        version: '1.0.0',
        description: 'Digital Signage Platform API',
      },
      servers: [
        {
          url: `http://localhost:${config.port}/api/v1`,
          description: 'Development server',
        },
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
        },
      },
      security: [
        {
          bearerAuth: [],
        },
      ],
    },
    apis: ['./src/routes/*.ts', './src/controllers/*.ts'],
  };

  const swaggerSpec = swaggerJsdoc(swaggerOptions);
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Initialize services and start server
async function startServer() {
  try {
    // Test database connection
    console.log('Testing database connection...');
    const dbConnected = await testConnection();
    if (!dbConnected) {
      throw new Error('Database connection failed');
    }
    console.log('✅ Database connected successfully');

    // Initialize Redis
    console.log('Initializing Redis...');
    await initRedis();
    console.log('✅ Redis connected successfully');

    // Start server
    server.listen(config.port, () => {
      console.log(`🚀 SignEdge API server running on port ${config.port}`);
      console.log(`📖 Environment: ${config.nodeEnv}`);
      
      if (config.nodeEnv === 'development') {
        console.log(`📚 API Documentation: http://localhost:${config.port}/api/docs`);
        console.log(`🔍 Health Check: http://localhost:${config.port}/api/v1/health`);
      }
    });

    // Graceful shutdown
    process.on('SIGTERM', gracefulShutdown);
    process.on('SIGINT', gracefulShutdown);

  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

async function gracefulShutdown(signal: string) {
  console.log(`\n🛑 Received ${signal}. Starting graceful shutdown...`);
  
  server.close(async () => {
    console.log('✅ HTTP server closed');
    
    try {
      // Close database connections
      const { closeConnection } = await import('./config/database');
      await closeConnection();
      console.log('✅ Database connections closed');
      
      // Close Redis connection
      const { redis } = await import('./config/redis');
      await redis.quit();
      console.log('✅ Redis connection closed');
      
      console.log('✅ Graceful shutdown completed');
      process.exit(0);
    } catch (error) {
      console.error('❌ Error during shutdown:', error);
      process.exit(1);
    }
  });

  // Force shutdown after 30 seconds
  setTimeout(() => {
    console.error('❌ Forced shutdown after timeout');
    process.exit(1);
  }, 30000);
}

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Start the server
startServer();