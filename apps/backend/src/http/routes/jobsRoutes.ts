import { Router } from 'express';
import { requireAuth } from '../middlewares/auth';
import { getJobsStatus, runJobManually } from '../controllers/jobsController';

const router = Router();

router.use(requireAuth);

router.get('/status', getJobsStatus);
router.post('/:name/run', runJobManually);

export default router;
