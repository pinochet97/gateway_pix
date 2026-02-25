import { Router } from 'express';
import { clientController } from '../controllers/clientController';
import { requireAuth } from '../middlewares/auth';

const router = Router();

// All client routes require admin auth
router.use(requireAuth);

router.post('/pf', (req, res, next) => clientController.createPF(req, res, next));
router.post('/pj', (req, res, next) => clientController.createPJ(req, res, next));
router.get('/', (req, res, next) => clientController.list(req, res, next));
router.get('/:id', (req, res, next) => clientController.getById(req, res, next));
router.post('/:id/kyc/review', (req, res, next) => clientController.reviewKYC(req, res, next));
router.patch('/:id/status', (req, res, next) => clientController.updateStatus(req, res, next));
router.get('/:id/balance', (req, res, next) => clientController.getBalance(req, res, next));
router.get('/:id/statement', (req, res, next) => clientController.getStatement(req, res, next));

export default router;
