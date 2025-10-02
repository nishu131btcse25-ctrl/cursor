import { Router } from 'express';
import { authenticate, authorize } from '@/middleware/auth';
import { UserRole } from '@signedge/shared';

const router = Router();

router.use(authenticate);

/**
 * @swagger
 * /templates:
 *   get:
 *     summary: Get templates
 *     tags: [Templates]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Templates retrieved successfully
 */
router.get('/', (req, res) => {
  res.json({ success: true, data: [], message: 'Templates endpoint - Coming soon' });
});

router.get('/:id', (req, res) => {
  res.json({ success: true, data: null, message: 'Get template endpoint - Coming soon' });
});

router.post('/', authorize([UserRole.CONTENT_MANAGER, UserRole.ORG_ADMIN, UserRole.SUPER_ADMIN]), (req, res) => {
  res.json({ success: true, data: null, message: 'Create template endpoint - Coming soon' });
});

router.put('/:id', authorize([UserRole.CONTENT_MANAGER, UserRole.ORG_ADMIN, UserRole.SUPER_ADMIN]), (req, res) => {
  res.json({ success: true, data: null, message: 'Update template endpoint - Coming soon' });
});

router.delete('/:id', authorize([UserRole.CONTENT_MANAGER, UserRole.ORG_ADMIN, UserRole.SUPER_ADMIN]), (req, res) => {
  res.json({ success: true, message: 'Delete template endpoint - Coming soon' });
});

export default router;