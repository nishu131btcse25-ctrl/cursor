import { Router } from 'express';
import { 
  login, 
  register, 
  refreshToken, 
  logout, 
  getProfile, 
  updateProfile, 
  changePassword,
  googleLogin,
  googleCallback
} from '../controllers/auth';
import { validateBody } from '../middleware/validation';
import { authenticate } from '../middleware/auth';
import { authRateLimit } from '../middleware/rateLimit';
import { LoginSchema, CreateUserSchema } from '@signedge/shared';
import { z } from 'zod';

const router = Router();

// Registration and login schemas
const RegisterSchema = CreateUserSchema.extend({
  password: z.string().min(8),
  organizationName: z.string().min(1)
});

const RefreshTokenSchema = z.object({
  refreshToken: z.string()
});

const UpdateProfileSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional()
});

const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(8),
  newPassword: z.string().min(8)
});

// Public routes
router.post('/login', authRateLimit, validateBody(LoginSchema), login);
router.post('/register', authRateLimit, validateBody(RegisterSchema), register);
router.post('/refresh', validateBody(RefreshTokenSchema), refreshToken);

// OAuth routes
router.get('/google', googleLogin);
router.get('/google/callback', googleCallback);

// Protected routes
router.post('/logout', authenticate, logout);
router.get('/profile', authenticate, getProfile);
router.put('/profile', authenticate, validateBody(UpdateProfileSchema), updateProfile);
router.put('/password', authenticate, validateBody(ChangePasswordSchema), changePassword);

export default router;