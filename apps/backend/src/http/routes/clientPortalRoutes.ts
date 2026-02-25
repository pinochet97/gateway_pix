import { Router } from 'express';
import { authenticateClient } from '../middlewares/clientAuth';
import * as ctrl from '../controllers/clientPortalController';

const router = Router();

// Public: client authentication
router.post('/client-auth/login', ctrl.clientLogin);

// Protected: requires client JWT
router.get('/client-auth/me', authenticateClient, ctrl.clientMe);

// Portal routes
router.get('/client-portal/dashboard', authenticateClient, ctrl.clientDashboard);
router.get('/client-portal/balance', authenticateClient, ctrl.clientBalance);
router.get('/client-portal/statement', authenticateClient, ctrl.clientStatement);

router.get('/client-portal/charges', authenticateClient, ctrl.clientCharges);
router.post('/client-portal/charges', authenticateClient, ctrl.clientCreateCharge);

router.get('/client-portal/payouts', authenticateClient, ctrl.clientPayouts);
router.post('/client-portal/payouts', authenticateClient, ctrl.clientCreatePayout);

router.get('/client-portal/api-keys', authenticateClient, ctrl.clientApiKeys);
router.post('/client-portal/api-keys', authenticateClient, ctrl.clientCreateApiKey);
router.delete('/client-portal/api-keys/:id', authenticateClient, ctrl.clientRevokeApiKey);

router.get('/client-portal/webhooks', authenticateClient, ctrl.clientWebhooks);
router.post('/client-portal/webhooks', authenticateClient, ctrl.clientCreateWebhook);
router.delete('/client-portal/webhooks/:id', authenticateClient, ctrl.clientDeleteWebhook);

export default router;
