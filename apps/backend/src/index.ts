import { config, isDevelopment } from '@/config';
import app from '@/app';
import { testConnection, closeConnection } from '@/utils/database';
import { redis } from '@/config/redis';
import logger from '@/utils/logger';
import { Server } from 'socket.io';
import { createServer } from 'http';

// Create HTTP server
const server = createServer(app);

// Initialize Socket.IO
const io = new Server(server, {
  cors: {
    origin: config.CORS_ORIGIN.split(',').map(o => o.trim()),
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  logger.info(`Socket connected: ${socket.id}`);
  
  // Handle device connections
  socket.on('device:register', (data) => {
    logger.info(`Device registered: ${data.deviceId}`);
    socket.join(`device:${data.deviceId}`);
  });
  
  // Handle user connections
  socket.on('user:register', (data) => {
    logger.info(`User registered: ${data.userId}`);
    socket.join(`user:${data.userId}`);
    socket.join(`org:${data.organizationId}`);
  });
  
  socket.on('disconnect', () => {
    logger.info(`Socket disconnected: ${socket.id}`);
  });
});

// Graceful shutdown handler
const gracefulShutdown = async (signal: string) => {
  logger.info(`Received ${signal}. Starting graceful shutdown...`);
  
  // Close server
  server.close(() => {
    logger.info('HTTP server closed');
  });
  
  // Close Socket.IO
  io.close(() => {
    logger.info('Socket.IO server closed');
  });
  
  // Close database connection
  await closeConnection();
  
  // Close Redis connection
  redis.disconnect();
  logger.info('Redis connection closed');
  
  logger.info('Graceful shutdown completed');
  process.exit(0);
};

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Start server
const startServer = async () => {
  try {
    // Test database connection
    const dbConnected = await testConnection();
    if (!dbConnected) {
      logger.error('Failed to connect to database');
      process.exit(1);
    }
    
    // Test Redis connection
    try {
      await redis.ping();
      logger.info('Redis connection established');
    } catch (error) {
      logger.error('Failed to connect to Redis:', error);
      process.exit(1);
    }
    
    // Start HTTP server
    server.listen(config.PORT, config.HOST, () => {
      logger.info(`Server running on http://${config.HOST}:${config.PORT}`);
      logger.info(`Environment: ${config.NODE_ENV}`);
      logger.info(`API Documentation: http://${config.HOST}:${config.PORT}/api-docs`);
      
      if (isDevelopment) {
        logger.info(`Health Check: http://${config.HOST}:${config.PORT}/health`);
      }
    });
    
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Export io for use in other modules
export { io };

// Start the server
startServer();