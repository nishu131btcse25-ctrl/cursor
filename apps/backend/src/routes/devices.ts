import { Router } from 'express';
import { authenticate, authorize, authenticateDevice } from '@/middleware/auth';
import { deviceLimiter } from '@/middleware/rateLimiter';
import { UserRole } from '@signedge/shared';

const router = Router();

// Device API routes (with API key authentication)
router.use('/api', deviceLimiter, authenticateDevice);

/**
 * @swagger
 * /devices/api/heartbeat:
 *   post:
 *     summary: Device heartbeat
 *     tags: [Device API]
 *     security:
 *       - apiKeyAuth: []
 *     responses:
 *       200:
 *         description: Heartbeat received
 */
router.post('/api/heartbeat', (req, res) => {
  res.json({ success: true, message: 'Device heartbeat endpoint - Coming soon' });
});

router.get('/api/manifest', (req, res) => {
  res.json({ success: true, data: null, message: 'Device manifest endpoint - Coming soon' });
});

router.post('/api/telemetry', (req, res) => {
  res.json({ success: true, message: 'Device telemetry endpoint - Coming soon' });
});

router.post('/api/events', (req, res) => {
  res.json({ success: true, message: 'Device events endpoint - Coming soon' });
});

// Management API routes (with JWT authentication)
router.use(authenticate);

/**
 * @swagger
 * /devices:
 *   get:
 *     summary: Get devices
 *     tags: [Devices]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Devices retrieved successfully
 */
router.get('/', (req, res) => {
  res.json({ success: true, data: [], message: 'Devices endpoint - Coming soon' });
});

router.get('/:id', (req, res) => {
  res.json({ success: true, data: null, message: 'Get device endpoint - Coming soon' });
});

router.post('/', authorize([UserRole.DEVICE_OPERATOR, UserRole.ORG_ADMIN, UserRole.SUPER_ADMIN]), (req, res) => {
  res.json({ success: true, data: null, message: 'Create device endpoint - Coming soon' });
});

router.put('/:id', authorize([UserRole.DEVICE_OPERATOR, UserRole.ORG_ADMIN, UserRole.SUPER_ADMIN]), (req, res) => {
  res.json({ success: true, data: null, message: 'Update device endpoint - Coming soon' });
});

router.delete('/:id', authorize([UserRole.DEVICE_OPERATOR, UserRole.ORG_ADMIN, UserRole.SUPER_ADMIN]), (req, res) => {
  res.json({ success: true, message: 'Delete device endpoint - Coming soon' });
});

router.post('/:id/commands', authorize([UserRole.DEVICE_OPERATOR, UserRole.ORG_ADMIN, UserRole.SUPER_ADMIN]), (req, res) => {
  res.json({ success: true, data: null, message: 'Send device command endpoint - Coming soon' });
});

export default router;