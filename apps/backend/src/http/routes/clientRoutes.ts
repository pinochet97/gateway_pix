import { Router } from 'express';
import { clientController } from '../controllers/clientController';
import { requireAuth } from '../middlewares/auth';

const router = Router();

router.use(requireAuth);

/**
 * @openapi
 * /api/v1/clients/pf:
 *   post:
 *     tags: [Clients]
 *     summary: Cadastrar cliente Pessoa Física
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, document, phone]
 *             properties:
 *               name:
 *                 type: string
 *                 example: João Silva
 *               email:
 *                 type: string
 *                 format: email
 *                 example: joao@email.com
 *               document:
 *                 type: string
 *                 example: '123.456.789-00'
 *               phone:
 *                 type: string
 *                 example: '+5511999999999'
 *     responses:
 *       201:
 *         description: Cliente PF criado
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Client'
 *       400:
 *         description: Dados inválidos
 *       409:
 *         description: CPF ou e-mail já cadastrado
 */
router.post('/pf', (req, res, next) => clientController.createPF(req, res, next));

/**
 * @openapi
 * /api/v1/clients/pj:
 *   post:
 *     tags: [Clients]
 *     summary: Cadastrar cliente Pessoa Jurídica
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, document, phone, trading_name]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Empresa LTDA
 *               email:
 *                 type: string
 *                 format: email
 *               document:
 *                 type: string
 *                 example: '12.345.678/0001-90'
 *               phone:
 *                 type: string
 *               trading_name:
 *                 type: string
 *                 example: Empresa
 *     responses:
 *       201:
 *         description: Cliente PJ criado
 *       400:
 *         description: Dados inválidos
 *       409:
 *         description: CNPJ ou e-mail já cadastrado
 */
router.post('/pj', (req, res, next) => clientController.createPJ(req, res, next));

/**
 * @openapi
 * /api/v1/clients:
 *   get:
 *     tags: [Clients]
 *     summary: Listar clientes
 *     description: Lista todos os clientes cadastrados com suporte a filtros e paginação.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, ACTIVE, BLOCKED, SUSPENDED]
 *         description: Filtrar por status
 *       - in: query
 *         name: kyc_status
 *         schema:
 *           type: string
 *           enum: [PENDING, APPROVED, REJECTED]
 *         description: Filtrar por status KYC
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Buscar por nome, CPF, CNPJ ou e-mail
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
 *         description: Lista de clientes
 */
router.get('/', (req, res, next) => clientController.list(req, res, next));

/**
 * @openapi
 * /api/v1/clients/{id}:
 *   get:
 *     tags: [Clients]
 *     summary: Detalhes de um cliente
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
 *         description: Dados do cliente
 *       404:
 *         description: Cliente não encontrado
 */
router.get('/:id', (req, res, next) => clientController.getById(req, res, next));

/**
 * @openapi
 * /api/v1/clients/{id}/kyc/review:
 *   post:
 *     tags: [Clients]
 *     summary: Aprovar ou rejeitar KYC
 *     description: Revisa o processo de KYC de um cliente, aprovando ou rejeitando.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [action]
 *             properties:
 *               action:
 *                 type: string
 *                 enum: [APPROVE, REJECT]
 *               reason:
 *                 type: string
 *                 description: Obrigatório em caso de rejeição
 *     responses:
 *       200:
 *         description: KYC revisado com sucesso
 *       400:
 *         description: Ação inválida
 *       404:
 *         description: Cliente não encontrado
 */
router.post('/:id/kyc/review', (req, res, next) => clientController.reviewKYC(req, res, next));

/**
 * @openapi
 * /api/v1/clients/{id}/status:
 *   patch:
 *     tags: [Clients]
 *     summary: Alterar status do cliente
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [ACTIVE, BLOCKED, SUSPENDED]
 *     responses:
 *       200:
 *         description: Status atualizado
 */
router.patch('/:id/status', (req, res, next) => clientController.updateStatus(req, res, next));

/**
 * @openapi
 * /api/v1/clients/{id}/balance:
 *   get:
 *     tags: [Ledger]
 *     summary: Consultar saldo de um cliente
 *     description: Retorna o saldo disponível, pendente e total de um cliente.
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
 *         description: Saldo do cliente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Balance'
 */
router.get('/:id/balance', (req, res, next) => clientController.getBalance(req, res, next));

/**
 * @openapi
 * /api/v1/clients/{id}/statement:
 *   get:
 *     tags: [Ledger]
 *     summary: Extrato de movimentações
 *     description: Retorna o extrato de movimentações do ledger de um cliente.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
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
 *           default: 50
 *     responses:
 *       200:
 *         description: Extrato do cliente
 */
router.get('/:id/statement', (req, res, next) => clientController.getStatement(req, res, next));

export default router;
