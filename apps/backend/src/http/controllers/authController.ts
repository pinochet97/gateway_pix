import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { getPool, logger } from '../../config';
import { generateToken } from '../middlewares/auth';
import { sendSuccess } from '../../shared/response';
import { UnauthorizedError, ValidationError } from '../../shared/errors';

// Validation schema
const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // Validate input
    const result = loginSchema.safeParse(req.body);
    if (!result.success) {
      const details: Record<string, string[]> = {};
      result.error.errors.forEach((err) => {
        const field = err.path.join('.');
        if (!details[field]) details[field] = [];
        details[field].push(err.message);
      });
      throw new ValidationError('Invalid login data', details);
    }

    const { email, password } = result.data;

    // Find admin user
    const pool = getPool();
    const queryResult = await pool.query(
      'SELECT id, email, password_hash, role, name, is_active FROM admin_users WHERE email = $1',
      [email]
    );

    if (queryResult.rows.length === 0) {
      logger.warn({ email }, 'Login attempt with unknown email');
      throw new UnauthorizedError('Invalid email or password');
    }

    const user = queryResult.rows[0];

    if (!user.is_active) {
      logger.warn({ email, userId: user.id }, 'Login attempt for inactive user');
      throw new UnauthorizedError('Account is deactivated');
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      logger.warn({ email, userId: user.id }, 'Login attempt with wrong password');
      throw new UnauthorizedError('Invalid email or password');
    }

    // Generate token
    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    // Update last login
    await pool.query(
      'UPDATE admin_users SET last_login_at = NOW() WHERE id = $1',
      [user.id]
    );

    logger.info({ email, userId: user.id, role: user.role }, 'Admin login successful');

    sendSuccess(res, {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function me(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Not authenticated');
    }

    const pool = getPool();
    const queryResult = await pool.query(
      'SELECT id, email, name, role, created_at, last_login_at FROM admin_users WHERE id = $1',
      [req.user.id]
    );

    if (queryResult.rows.length === 0) {
      throw new UnauthorizedError('User not found');
    }

    sendSuccess(res, { user: queryResult.rows[0] });
  } catch (error) {
    next(error);
  }
}

export async function changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Not authenticated');
    }

    const changePasswordSchema = z.object({
      currentPassword: z.string().min(1, 'Current password is required'),
      newPassword: z.string().min(8, 'New password must be at least 8 characters'),
    });

    const result = changePasswordSchema.safeParse(req.body);
    if (!result.success) {
      const details: Record<string, string[]> = {};
      result.error.errors.forEach((err) => {
        const field = err.path.join('.');
        if (!details[field]) details[field] = [];
        details[field].push(err.message);
      });
      throw new ValidationError('Invalid data', details);
    }

    const { currentPassword, newPassword } = result.data;

    const pool = getPool();
    const queryResult = await pool.query(
      'SELECT id, password_hash FROM admin_users WHERE id = $1',
      [req.user.id]
    );

    if (queryResult.rows.length === 0) {
      throw new UnauthorizedError('User not found');
    }

    const user = queryResult.rows[0];
    const isValidPassword = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isValidPassword) {
      throw new UnauthorizedError('Current password is incorrect');
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    await pool.query(
      'UPDATE admin_users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
      [newHash, req.user.id]
    );

    logger.info({ userId: req.user.id }, 'Password changed successfully');
    sendSuccess(res, { message: 'Password changed successfully' });
  } catch (error) {
    next(error);
  }
}
