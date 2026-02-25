import { Router } from 'express';
import { getDashboardStats } from '../controllers/dashboardController';
import { requireAuth } from '../middlewares/auth';

const router = Router();

/**
 * @openapi
 * /api/v1/dashboard/stats:
 *   get:
 *     tags: [Dashboard]
 *     summary: Estatísticas do sistema
 *     description: Retorna KPIs do sistema incluindo total de clientes, cobranças, payouts e últimas transações.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Estatísticas do dashboard
 */
router.get('/stats', requireAuth, getDashboardStats);

export default router;
