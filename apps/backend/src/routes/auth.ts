import { Router } from 'express';
import * as authController from '@/controllers/auth';
import { authenticate } from '@/middleware/auth';
import { authLimiter } from '@/middleware/rateLimiter';

const router = Router();

// Apply auth rate limiter to all auth routes
router.use(authLimiter);

// Public routes
router.post('/login', authController.login);
router.post('/register', authController.register);
router.post('/refresh', authController.refreshToken);

// Protected routes
router.use(authenticate);
router.get('/me', authController.getProfile);
router.post('/logout', authController.logout);
router.post('/change-password', authController.changePassword);

export default router;