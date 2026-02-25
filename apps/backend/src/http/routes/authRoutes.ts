import { Router } from 'express';
import { login, me, changePassword } from '../controllers/authController';
import { authenticate, authorize } from '../middlewares/auth';
import { authRateLimiter } from '../middlewares/rateLimiter';

const router = Router();

/**
 * @openapi
 * /api/v1/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Login de administrador
 *     description: Autentica um administrador e retorna um token JWT válido por 24 horas.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *     responses:
 *       200:
 *         description: Login realizado com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/LoginResponse'
 *       401:
 *         description: Credenciais inválidas
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       429:
 *         description: Rate limit excedido
 */
router.post('/login', authRateLimiter, login);

/**
 * @openapi
 * /api/v1/auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Perfil do administrador autenticado
 *     description: Retorna os dados do administrador autenticado pelo token JWT.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dados do administrador
 *       401:
 *         description: Token inválido ou expirado
 */
router.get('/me', authenticate, me);

/**
 * @openapi
 * /api/v1/auth/change-password:
 *   put:
 *     tags: [Auth]
 *     summary: Alterar senha
 *     description: Altera a senha do administrador autenticado.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword]
 *             properties:
 *               currentPassword:
 *                 type: string
 *               newPassword:
 *                 type: string
 *                 minLength: 8
 *     responses:
 *       200:
 *         description: Senha alterada com sucesso
 *       400:
 *         description: Senha atual incorreta
 *       401:
 *         description: Não autenticado
 */
router.put('/change-password', authenticate, changePassword);

export { router as authRoutes };
