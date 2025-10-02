import { Router } from 'express';
import authRoutes from './auth';
import assetRoutes from './assets';
import deviceRoutes from './devices';
// Import other route modules as they are created

const router = Router();

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'SignEdge API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// API routes
router.use('/auth', authRoutes);
router.use('/assets', assetRoutes);
router.use('/devices', deviceRoutes);

// TODO: Add other routes
// router.use('/templates', templateRoutes);
// router.use('/playlists', playlistRoutes);
// router.use('/schedules', scheduleRoutes);
// router.use('/organizations', organizationRoutes);
// router.use('/users', userRoutes);
// router.use('/analytics', analyticsRoutes);

export default router;