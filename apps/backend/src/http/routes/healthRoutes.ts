import { Router } from 'express';
import { healthCheck, readinessCheck, livenessCheck } from '../controllers/healthController';

const router = Router();

/**
 * @openapi
 * /health:
 *   get:
 *     tags: [Health]
 *     summary: Health check completo
 *     description: Retorna o status de saúde do sistema, incluindo banco de dados e uso de memória.
 *     responses:
 *       200:
 *         description: Sistema saudável
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/HealthCheck'
 */
router.get('/health', healthCheck);

/**
 * @openapi
 * /health/ready:
 *   get:
 *     tags: [Health]
 *     summary: Readiness probe
 *     description: Verifica se o sistema está pronto para receber requisições (banco de dados conectado).
 *     responses:
 *       200:
 *         description: Sistema pronto
 *       503:
 *         description: Sistema não está pronto
 */
router.get('/health/ready', readinessCheck);

/**
 * @openapi
 * /health/live:
 *   get:
 *     tags: [Health]
 *     summary: Liveness probe
 *     description: Verifica se o processo está vivo. Usado por Kubernetes para restart automático.
 *     responses:
 *       200:
 *         description: Processo vivo
 */
router.get('/health/live', livenessCheck);

export { router as healthRoutes };
