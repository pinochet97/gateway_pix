import { Router } from 'express';
import { login, me, changePassword } from '../controllers/authController';
import { authenticate, authorize } from '../middlewares/auth';
import { authRateLimiter } from '../middlewares/rateLimiter';

const router = Router();

/**
 * @route   POST /api/v1/auth/login
 * @desc    Authenticate admin user and return JWT token
 * @access  Public
 */
router.post('/login', authRateLimiter, login);

/**
 * @route   GET /api/v1/auth/me
 * @desc    Get current authenticated user profile
 * @access  Private (any role)
 */
router.get('/me', authenticate, me);

/**
 * @route   PUT /api/v1/auth/change-password
 * @desc    Change current user password
 * @access  Private (any role)
 */
router.put('/change-password', authenticate, changePassword);

export { router as authRoutes };
