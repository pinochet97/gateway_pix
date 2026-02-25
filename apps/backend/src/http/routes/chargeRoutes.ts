import { Router } from 'express';
import { chargeController } from '../controllers/chargeController';
import { requireAuth } from '../middlewares/auth';

const router = Router();

// Webhook endpoint (no auth - uses provider signature validation)
router.post('/webhook', (req, res, next) => chargeController.webhook(req, res, next));

// Admin routes
router.use(requireAuth);
router.post('/', (req, res, next) => chargeController.create(req, res, next));
router.get('/', (req, res, next) => chargeController.list(req, res, next));
router.get('/:id', (req, res, next) => chargeController.getById(req, res, next));
router.post('/:id/simulate-payment', (req, res, next) => chargeController.simulatePayment(req, res, next));

export default router;
