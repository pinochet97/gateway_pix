import { Router } from 'express';
import { payoutController } from '../controllers/payoutController';
import { requireAuth } from '../middlewares/auth';

const router = Router();

// Webhook endpoint (no auth)
router.post('/webhook', (req, res, next) => payoutController.webhook(req, res, next));

// Admin routes
router.use(requireAuth);
router.post('/', (req, res, next) => payoutController.create(req, res, next));
router.get('/', (req, res, next) => payoutController.list(req, res, next));
router.get('/:id', (req, res, next) => payoutController.getById(req, res, next));
router.post('/:id/process', (req, res, next) => payoutController.process(req, res, next));
router.post('/:id/simulate-success', (req, res, next) => payoutController.simulateSuccess(req, res, next));
router.post('/:id/simulate-failure', (req, res, next) => payoutController.simulateFailure(req, res, next));

export default router;
