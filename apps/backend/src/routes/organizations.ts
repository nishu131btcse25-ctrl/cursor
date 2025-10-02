import { Router } from 'express';
import { authenticate, authorize } from '@/middleware/auth';
import { UserRole } from '@signedge/shared';

const router = Router();

router.use(authenticate);

/**
 * @swagger
 * /organizations:
 *   get:
 *     summary: Get organizations
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Organizations retrieved successfully
 */
router.get('/', authorize([UserRole.SUPER_ADMIN]), (req, res) => {
  res.json({ success: true, data: [], message: 'Organizations endpoint - Coming soon' });
});

router.get('/:id', (req, res) => {
  res.json({ success: true, data: null, message: 'Get organization endpoint - Coming soon' });
});

router.post('/', authorize([UserRole.SUPER_ADMIN]), (req, res) => {
  res.json({ success: true, data: null, message: 'Create organization endpoint - Coming soon' });
});

router.put('/:id', authorize([UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN]), (req, res) => {
  res.json({ success: true, data: null, message: 'Update organization endpoint - Coming soon' });
});

export default router;