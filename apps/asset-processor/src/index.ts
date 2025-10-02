import dotenv from 'dotenv';
import Queue from 'bull';
import { createClient } from 'redis';
import { db } from '../../backend/src/config/database';
import { assets } from '../../backend/src/models/schema';
import { eq } from 'drizzle-orm';
import { AssetStatus } from '@signedge/shared';
import { ImageProcessor } from './processors/ImageProcessor';
import { VideoProcessor } from './processors/VideoProcessor';
import { AudioProcessor } from './processors/AudioProcessor';
import { logger } from './utils/logger';

// Load environment variables
dotenv.config();

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';
const CONCURRENCY = parseInt(process.env.WORKER_CONCURRENCY || '5', 10);

// Create Redis connection for Bull
const redis = createClient({ url: REDIS_URL });

// Create processing queues
const imageQueue = new Queue('image processing', REDIS_URL, {
  defaultJobOptions: {
    removeOnComplete: 100,
    removeOnFail: 50,
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
  },
});

const videoQueue = new Queue('video processing', REDIS_URL, {
  defaultJobOptions: {
    removeOnComplete: 50,
    removeOnFail: 25,
    attempts: 2,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
  },
});

const audioQueue = new Queue('audio processing', REDIS_URL, {
  defaultJobOptions: {
    removeOnComplete: 100,
    removeOnFail: 50,
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
  },
});

// Initialize processors
const imageProcessor = new ImageProcessor();
const videoProcessor = new VideoProcessor();
const audioProcessor = new AudioProcessor();

// Job processing handlers
imageQueue.process(CONCURRENCY, async (job) => {
  const { assetId, filePath, mimeType } = job.data;
  
  try {
    logger.info(`Processing image asset ${assetId}`, { filePath, mimeType });
    
    // Update asset status to processing
    await db
      .update(assets)
      .set({ status: AssetStatus.PROCESSING })
      .where(eq(assets.id, assetId));

    // Process the image
    const result = await imageProcessor.process(filePath, mimeType);
    
    // Update asset with processing results
    await db
      .update(assets)
      .set({
        status: AssetStatus.READY,
        metadata: result.metadata,
        thumbnailUrl: result.thumbnailUrl,
        updatedAt: new Date()
      })
      .where(eq(assets.id, assetId));

    logger.info(`Successfully processed image asset ${assetId}`, result);
    return result;
  } catch (error) {
    logger.error(`Failed to process image asset ${assetId}`, error);
    
    // Update asset status to failed
    await db
      .update(assets)
      .set({ status: AssetStatus.FAILED })
      .where(eq(assets.id, assetId));
    
    throw error;
  }
});

videoQueue.process(CONCURRENCY, async (job) => {
  const { assetId, filePath, mimeType } = job.data;
  
  try {
    logger.info(`Processing video asset ${assetId}`, { filePath, mimeType });
    
    // Update asset status to processing
    await db
      .update(assets)
      .set({ status: AssetStatus.PROCESSING })
      .where(eq(assets.id, assetId));

    // Process the video
    const result = await videoProcessor.process(filePath, mimeType);
    
    // Update asset with processing results
    await db
      .update(assets)
      .set({
        status: AssetStatus.READY,
        metadata: result.metadata,
        thumbnailUrl: result.thumbnailUrl,
        duration: result.metadata.duration,
        updatedAt: new Date()
      })
      .where(eq(assets.id, assetId));

    logger.info(`Successfully processed video asset ${assetId}`, result);
    return result;
  } catch (error) {
    logger.error(`Failed to process video asset ${assetId}`, error);
    
    // Update asset status to failed
    await db
      .update(assets)
      .set({ status: AssetStatus.FAILED })
      .where(eq(assets.id, assetId));
    
    throw error;
  }
});

audioQueue.process(CONCURRENCY, async (job) => {
  const { assetId, filePath, mimeType } = job.data;
  
  try {
    logger.info(`Processing audio asset ${assetId}`, { filePath, mimeType });
    
    // Update asset status to processing
    await db
      .update(assets)
      .set({ status: AssetStatus.PROCESSING })
      .where(eq(assets.id, assetId));

    // Process the audio
    const result = await audioProcessor.process(filePath, mimeType);
    
    // Update asset with processing results
    await db
      .update(assets)
      .set({
        status: AssetStatus.READY,
        metadata: result.metadata,
        duration: result.metadata.duration,
        updatedAt: new Date()
      })
      .where(eq(assets.id, assetId));

    logger.info(`Successfully processed audio asset ${assetId}`, result);
    return result;
  } catch (error) {
    logger.error(`Failed to process audio asset ${assetId}`, error);
    
    // Update asset status to failed
    await db
      .update(assets)
      .set({ status: AssetStatus.FAILED })
      .where(eq(assets.id, assetId));
    
    throw error;
  }
});

// Queue event handlers
const setupQueueEvents = (queue: Queue.Queue, name: string) => {
  queue.on('completed', (job, result) => {
    logger.info(`${name} job completed`, { jobId: job.id, result });
  });

  queue.on('failed', (job, err) => {
    logger.error(`${name} job failed`, { jobId: job.id, error: err.message });
  });

  queue.on('stalled', (job) => {
    logger.warn(`${name} job stalled`, { jobId: job.id });
  });

  queue.on('progress', (job, progress) => {
    logger.debug(`${name} job progress`, { jobId: job.id, progress });
  });
};

setupQueueEvents(imageQueue, 'Image');
setupQueueEvents(videoQueue, 'Video');
setupQueueEvents(audioQueue, 'Audio');

// Function to add jobs to appropriate queues
export const addProcessingJob = async (assetId: string, filePath: string, mimeType: string) => {
  const jobData = { assetId, filePath, mimeType };
  
  if (mimeType.startsWith('image/')) {
    return await imageQueue.add('process-image', jobData);
  } else if (mimeType.startsWith('video/')) {
    return await videoQueue.add('process-video', jobData);
  } else if (mimeType.startsWith('audio/')) {
    return await audioQueue.add('process-audio', jobData);
  } else {
    throw new Error(`Unsupported MIME type: ${mimeType}`);
  }
};

// Graceful shutdown
const gracefulShutdown = async (signal: string) => {
  logger.info(`Received ${signal}. Starting graceful shutdown...`);
  
  try {
    // Close queues
    await Promise.all([
      imageQueue.close(),
      videoQueue.close(),
      audioQueue.close()
    ]);
    
    // Close Redis connection
    await redis.quit();
    
    logger.info('Graceful shutdown completed');
    process.exit(0);
  } catch (error) {
    logger.error('Error during shutdown:', error);
    process.exit(1);
  }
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
  logger.error('Unhandled Rejection:', { reason, promise });
  process.exit(1);
});

// Start the worker
async function startWorker() {
  try {
    logger.info('Starting SignEdge Asset Processor...');
    logger.info(`Worker concurrency: ${CONCURRENCY}`);
    logger.info('Asset processor is ready to process jobs');
  } catch (error) {
    logger.error('Failed to start asset processor:', error);
    process.exit(1);
  }
}

startWorker();