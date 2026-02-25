import { Router } from 'express';
import { payoutController } from '../controllers/payoutController';
import { requireAuth } from '../middlewares/auth';

const router = Router();

/**
 * @openapi
 * /api/v1/payouts/webhook:
 *   post:
 *     tags: [Payouts]
 *     summary: Webhook de payout
 *     description: Endpoint para receber notificações de status de payout do provedor Pix.
 *     responses:
 *       200:
 *         description: Webhook processado
 */
router.post('/webhook', (req, res, next) => payoutController.webhook(req, res, next));

router.use(requireAuth);

/**
 * @openapi
 * /api/v1/payouts:
 *   post:
 *     tags: [Payouts]
 *     summary: Criar payout
 *     description: Cria uma nova solicitação de pagamento de saída via Pix.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreatePayoutRequest'
 *     responses:
 *       201:
 *         description: Payout criado
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Payout'
 *       400:
 *         description: Dados inválidos ou saldo insuficiente
 *   get:
 *     tags: [Payouts]
 *     summary: Listar payouts
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, PROCESSING, COMPLETED, FAILED]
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
 *         description: Lista de payouts
 */
router.post('/', (req, res, next) => payoutController.create(req, res, next));
router.get('/', (req, res, next) => payoutController.list(req, res, next));

/**
 * @openapi
 * /api/v1/payouts/{id}:
 *   get:
 *     tags: [Payouts]
 *     summary: Detalhes de um payout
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
 *         description: Dados do payout
 *       404:
 *         description: Payout não encontrado
 */
router.get('/:id', (req, res, next) => payoutController.getById(req, res, next));

/**
 * @openapi
 * /api/v1/payouts/{id}/process:
 *   post:
 *     tags: [Payouts]
 *     summary: Processar payout
 *     description: Aprova e envia o payout para processamento no provedor Pix.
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
 *         description: Payout enviado para processamento
 *       400:
 *         description: Payout não pode ser processado
 */
router.post('/:id/process', (req, res, next) => payoutController.process(req, res, next));

/**
 * @openapi
 * /api/v1/payouts/{id}/simulate-success:
 *   post:
 *     tags: [Payouts]
 *     summary: Simular sucesso (dev only)
 *     description: Simula a conclusão bem-sucedida de um payout. Apenas em desenvolvimento.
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
 *         description: Payout marcado como concluído
 */
router.post('/:id/simulate-success', (req, res, next) => payoutController.simulateSuccess(req, res, next));

/**
 * @openapi
 * /api/v1/payouts/{id}/simulate-failure:
 *   post:
 *     tags: [Payouts]
 *     summary: Simular falha (dev only)
 *     description: Simula a falha de um payout. Apenas em desenvolvimento.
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
 *         description: Payout marcado como falho
 */
router.post('/:id/simulate-failure', (req, res, next) => payoutController.simulateFailure(req, res, next));

export default router;
