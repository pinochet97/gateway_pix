import { Router } from 'express';
import { healthCheck, readinessCheck, livenessCheck } from '../controllers/healthController';

const router = Router();

/**
 * @route   GET /health
 * @desc    Full health check with database and memory status
 * @access  Public
 */
router.get('/health', healthCheck);

/**
 * @route   GET /health/ready
 * @desc    Readiness probe (checks database connectivity)
 * @access  Public
 */
router.get('/health/ready', readinessCheck);

/**
 * @route   GET /health/live
 * @desc    Liveness probe (checks if process is alive)
 * @access  Public
 */
router.get('/health/live', livenessCheck);

export { router as healthRoutes };
