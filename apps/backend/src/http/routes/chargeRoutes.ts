import { Router } from 'express';
import { chargeController } from '../controllers/chargeController';
import { requireAuth } from '../middlewares/auth';

const router = Router();

/**
 * @openapi
 * /api/v1/charges/webhook:
 *   post:
 *     tags: [Charges]
 *     summary: Webhook de pagamento
 *     description: Endpoint para receber notificações de pagamento do provedor Pix. Não requer autenticação JWT (usa validação de assinatura do provedor).
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               charge_id:
 *                 type: string
 *                 format: uuid
 *               status:
 *                 type: string
 *                 enum: [PAID, FAILED]
 *     responses:
 *       200:
 *         description: Webhook processado
 */
router.post('/webhook', (req, res, next) => chargeController.webhook(req, res, next));

router.use(requireAuth);

/**
 * @openapi
 * /api/v1/charges:
 *   post:
 *     tags: [Charges]
 *     summary: Criar cobrança Pix
 *     description: Cria uma nova cobrança Pix com QR Code. Suporta idempotência via campo idempotency_key.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateChargeRequest'
 *     responses:
 *       201:
 *         description: Cobrança criada
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Charge'
 *       400:
 *         description: Dados inválidos
 *       409:
 *         description: Idempotency key já utilizada
 *   get:
 *     tags: [Charges]
 *     summary: Listar cobranças
 *     description: Lista todas as cobranças com filtros e paginação.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [CREATED, PAID, EXPIRED, CANCELLED]
 *       - in: query
 *         name: client_id
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Lista de cobranças
 */
router.post('/', (req, res, next) => chargeController.create(req, res, next));
router.get('/', (req, res, next) => chargeController.list(req, res, next));

/**
 * @openapi
 * /api/v1/charges/{id}:
 *   get:
 *     tags: [Charges]
 *     summary: Detalhes de uma cobrança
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
 *         description: Dados da cobrança
 *       404:
 *         description: Cobrança não encontrada
 */
router.get('/:id', (req, res, next) => chargeController.getById(req, res, next));

/**
 * @openapi
 * /api/v1/charges/{id}/simulate-payment:
 *   post:
 *     tags: [Charges]
 *     summary: Simular pagamento (dev only)
 *     description: Simula o pagamento de uma cobrança para fins de teste. Disponível apenas em ambiente de desenvolvimento.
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
 *         description: Pagamento simulado com sucesso
 *       400:
 *         description: Cobrança não pode ser paga
 *       404:
 *         description: Cobrança não encontrada
 */
router.post('/:id/simulate-payment', (req, res, next) => chargeController.simulatePayment(req, res, next));

export default router;
