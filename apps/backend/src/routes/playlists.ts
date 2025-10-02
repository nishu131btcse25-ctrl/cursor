import { Router } from 'express';
import { authenticate, authorize } from '@/middleware/auth';
import { UserRole } from '@signedge/shared';

const router = Router();

router.use(authenticate);

/**
 * @swagger
 * /playlists:
 *   get:
 *     summary: Get playlists
 *     tags: [Playlists]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Playlists retrieved successfully
 */
router.get('/', (req, res) => {
  res.json({ success: true, data: [], message: 'Playlists endpoint - Coming soon' });
});

router.get('/:id', (req, res) => {
  res.json({ success: true, data: null, message: 'Get playlist endpoint - Coming soon' });
});

router.post('/', authorize([UserRole.CONTENT_MANAGER, UserRole.ORG_ADMIN, UserRole.SUPER_ADMIN]), (req, res) => {
  res.json({ success: true, data: null, message: 'Create playlist endpoint - Coming soon' });
});

router.put('/:id', authorize([UserRole.CONTENT_MANAGER, UserRole.ORG_ADMIN, UserRole.SUPER_ADMIN]), (req, res) => {
  res.json({ success: true, data: null, message: 'Update playlist endpoint - Coming soon' });
});

router.delete('/:id', authorize([UserRole.CONTENT_MANAGER, UserRole.ORG_ADMIN, UserRole.SUPER_ADMIN]), (req, res) => {
  res.json({ success: true, message: 'Delete playlist endpoint - Coming soon' });
});

export default router;