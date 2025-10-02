import { Router } from 'express';
import { authenticate, authorize } from '@/middleware/auth';
import { uploadLimiter } from '@/middleware/rateLimiter';
import { UserRole } from '@signedge/shared';

const router = Router();

router.use(authenticate);

/**
 * @swagger
 * /assets:
 *   get:
 *     summary: Get assets
 *     tags: [Assets]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Assets retrieved successfully
 */
router.get('/', (req, res) => {
  res.json({ success: true, data: [], message: 'Assets endpoint - Coming soon' });
});

router.get('/:id', (req, res) => {
  res.json({ success: true, data: null, message: 'Get asset endpoint - Coming soon' });
});

/**
 * @swagger
 * /assets/upload:
 *   post:
 *     summary: Upload asset
 *     tags: [Assets]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Asset uploaded successfully
 */
router.post('/upload', uploadLimiter, authorize([UserRole.CONTENT_MANAGER, UserRole.ORG_ADMIN, UserRole.SUPER_ADMIN]), (req, res) => {
  res.json({ success: true, data: null, message: 'Upload asset endpoint - Coming soon' });
});

router.put('/:id', authorize([UserRole.CONTENT_MANAGER, UserRole.ORG_ADMIN, UserRole.SUPER_ADMIN]), (req, res) => {
  res.json({ success: true, data: null, message: 'Update asset endpoint - Coming soon' });
});

router.delete('/:id', authorize([UserRole.CONTENT_MANAGER, UserRole.ORG_ADMIN, UserRole.SUPER_ADMIN]), (req, res) => {
  res.json({ success: true, message: 'Delete asset endpoint - Coming soon' });
});

export default router;