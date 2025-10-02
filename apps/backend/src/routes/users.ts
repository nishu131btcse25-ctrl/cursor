import { Router } from 'express';
import { authenticate, authorize } from '@/middleware/auth';
import { UserRole } from '@signedge/shared';

const router = Router();

// All user routes require authentication
router.use(authenticate);

/**
 * @swagger
 * /users:
 *   get:
 *     summary: Get users
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Users retrieved successfully
 */
router.get('/', authorize([UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN]), (req, res) => {
  res.json({ success: true, data: [], message: 'Users endpoint - Coming soon' });
});

/**
 * @swagger
 * /users/{id}:
 *   get:
 *     summary: Get user by ID
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: User retrieved successfully
 */
router.get('/:id', (req, res) => {
  res.json({ success: true, data: null, message: 'Get user endpoint - Coming soon' });
});

router.post('/', authorize([UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN]), (req, res) => {
  res.json({ success: true, data: null, message: 'Create user endpoint - Coming soon' });
});

router.put('/:id', authorize([UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN]), (req, res) => {
  res.json({ success: true, data: null, message: 'Update user endpoint - Coming soon' });
});

router.delete('/:id', authorize([UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN]), (req, res) => {
  res.json({ success: true, message: 'Delete user endpoint - Coming soon' });
});

export default router;