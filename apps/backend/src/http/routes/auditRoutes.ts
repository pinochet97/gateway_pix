import { Router } from 'express';
import { auditController } from '../controllers/auditController';
import { requireAuth } from '../middlewares/auth';

const router = Router();

router.use(requireAuth);

/**
 * @openapi
 * /api/v1/audit:
 *   get:
 *     tags: [Audit]
 *     summary: Listar registros de auditoria
 *     description: Lista todos os registros de auditoria com filtros e paginação.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: action
 *         schema:
 *           type: string
 *         description: Filtrar por tipo de ação
 *       - in: query
 *         name: resource_type
 *         schema:
 *           type: string
 *         description: Filtrar por tipo de recurso
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *     responses:
 *       200:
 *         description: Lista de registros de auditoria
 */
router.get('/', (req, res, next) => auditController.search(req, res, next));

/**
 * @openapi
 * /api/v1/audit/{resourceType}/{resourceId}:
 *   get:
 *     tags: [Audit]
 *     summary: Auditoria por recurso
 *     description: Retorna todos os registros de auditoria de um recurso específico.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: resourceType
 *         required: true
 *         schema:
 *           type: string
 *         description: Tipo do recurso (client, charge, payout)
 *       - in: path
 *         name: resourceId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Registros de auditoria do recurso
 */
router.get('/:resourceType/:resourceId', (req, res, next) => auditController.getByResource(req, res, next));

export default router;
