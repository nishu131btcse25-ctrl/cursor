import { Router, Request, Response } from 'express';
import { testConnection } from '@/utils/database';
import { redis } from '@/config/redis';
import { config } from '@/config';
import logger from '@/utils/logger';

const router = Router();

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Health check endpoint
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Service is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: healthy
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                 services:
 *                   type: object
 *                   properties:
 *                     database:
 *                       type: string
 *                       example: healthy
 *                     redis:
 *                       type: string
 *                       example: healthy
 *       503:
 *         description: Service is unhealthy
 */
router.get('/', async (req: Request, res: Response) => {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: config.NODE_ENV,
    services: {
      database: 'unknown',
      redis: 'unknown',
    },
  };

  let isHealthy = true;

  // Check database connection
  try {
    const dbHealthy = await testConnection();
    health.services.database = dbHealthy ? 'healthy' : 'unhealthy';
    if (!dbHealthy) isHealthy = false;
  } catch (error) {
    health.services.database = 'unhealthy';
    isHealthy = false;
    logger.error('Database health check failed:', error);
  }

  // Check Redis connection
  try {
    await redis.ping();
    health.services.redis = 'healthy';
  } catch (error) {
    health.services.redis = 'unhealthy';
    isHealthy = false;
    logger.error('Redis health check failed:', error);
  }

  if (!isHealthy) {
    health.status = 'unhealthy';
    res.status(503);
  }

  res.json(health);
});

/**
 * @swagger
 * /health/ready:
 *   get:
 *     summary: Readiness check endpoint
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Service is ready
 *       503:
 *         description: Service is not ready
 */
router.get('/ready', async (req: Request, res: Response) => {
  try {
    // Check if all critical services are available
    const dbHealthy = await testConnection();
    await redis.ping();

    if (dbHealthy) {
      res.status(200).json({ status: 'ready' });
    } else {
      res.status(503).json({ status: 'not ready' });
    }
  } catch (error) {
    logger.error('Readiness check failed:', error);
    res.status(503).json({ status: 'not ready' });
  }
});

/**
 * @swagger
 * /health/live:
 *   get:
 *     summary: Liveness check endpoint
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Service is alive
 */
router.get('/live', (req: Request, res: Response) => {
  res.status(200).json({ status: 'alive' });
});

export default router;