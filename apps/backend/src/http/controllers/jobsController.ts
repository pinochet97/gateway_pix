import { Request, Response } from 'express';
import { jobScheduler } from '../../jobs';
import { sendSuccess } from '../../shared/response';

/**
 * @swagger
 * /api/v1/jobs/status:
 *   get:
 *     summary: Status dos jobs agendados
 *     tags: [Jobs]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Status de todos os jobs
 */
export async function getJobsStatus(req: Request, res: Response): Promise<void> {
  const jobs = jobScheduler.getStatus();
  sendSuccess(res, { jobs });
}

/**
 * @swagger
 * /api/v1/jobs/{name}/run:
 *   post:
 *     summary: Executar um job manualmente
 *     tags: [Jobs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Job executado com sucesso
 */
export async function runJobManually(req: Request, res: Response): Promise<void> {
  const { name } = req.params;
  
  const jobs = jobScheduler.getStatus();
  const job = jobs.find(j => j.name === name);
  
  if (!job) {
    res.status(404).json({ error: `Job '${name}' not found` });
    return;
  }

  if (job.isRunning) {
    res.status(409).json({ error: `Job '${name}' is already running` });
    return;
  }

  // Import and run the specific job
  try {
    switch (name) {
      case 'balance-release': {
        const { balanceReleaseJob } = await import('../../jobs/balanceRelease.job');
        await balanceReleaseJob();
        break;
      }
      case 'auto-approve-payout': {
        const { autoApprovePayoutJob } = await import('../../jobs/autoApprovePayout.job');
        await autoApprovePayoutJob();
        break;
      }
      case 'antifraud-engine': {
        const { antifraudJob } = await import('../../jobs/antifraud.job');
        await antifraudJob();
        break;
      }
      case 'reconciliation': {
        const { reconciliationJob } = await import('../../jobs/reconciliation.job');
        await reconciliationJob();
        break;
      }
      case 'expire-charges': {
        const { expireChargesJob } = await import('../../jobs/expireCharges.job');
        await expireChargesJob();
        break;
      }
      default:
        res.status(404).json({ error: `Job '${name}' not found` });
        return;
    }

    sendSuccess(res, { message: `Job '${name}' executed successfully` });
  } catch (error) {
    res.status(500).json({ error: `Job '${name}' failed`, details: (error as Error).message });
  }
}
