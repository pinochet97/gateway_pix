import { Router } from 'express';
import { auditController } from '../controllers/auditController';
import { requireAuth } from '../middlewares/auth';

const router = Router();

router.use(requireAuth);
router.get('/', (req, res, next) => auditController.search(req, res, next));
router.get('/:resourceType/:resourceId', (req, res, next) => auditController.getByResource(req, res, next));

export default router;
