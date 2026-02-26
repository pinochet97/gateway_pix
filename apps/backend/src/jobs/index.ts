import { jobScheduler } from './scheduler';
import { balanceReleaseJob } from './balanceRelease.job';
import { autoApprovePayoutJob } from './autoApprovePayout.job';
import { antifraudJob } from './antifraud.job';
import { reconciliationJob } from './reconciliation.job';
import { expireChargesJob } from './expireCharges.job';

/**
 * Inicializa todos os jobs agendados da plataforma.
 * 
 * Intervalos:
 * - Liberação de saldo: a cada 5 minutos
 * - Auto-aprovação de payouts: a cada 2 minutos
 * - Antifraude: a cada 3 minutos
 * - Conciliação: a cada 30 minutos
 * - Expiração de cobranças: a cada 1 minuto
 */
export function initializeJobs(): void {
  // Liberação de saldo (D+1/D+2) - a cada 5 minutos
  jobScheduler.register('balance-release', 5 * 60 * 1000, balanceReleaseJob);

  // Auto-aprovação de payouts - a cada 2 minutos
  jobScheduler.register('auto-approve-payout', 2 * 60 * 1000, autoApprovePayoutJob);

  // Motor de antifraude - a cada 3 minutos
  jobScheduler.register('antifraud-engine', 3 * 60 * 1000, antifraudJob);

  // Conciliação automática - a cada 30 minutos
  jobScheduler.register('reconciliation', 30 * 60 * 1000, reconciliationJob);

  // Expiração de cobranças - a cada 1 minuto
  jobScheduler.register('expire-charges', 1 * 60 * 1000, expireChargesJob);

  // Iniciar todos os jobs
  jobScheduler.start();
}

export { jobScheduler } from './scheduler';
export { balanceReleaseJob } from './balanceRelease.job';
export { autoApprovePayoutJob } from './autoApprovePayout.job';
export { antifraudJob } from './antifraud.job';
export { reconciliationJob } from './reconciliation.job';
export { expireChargesJob } from './expireCharges.job';
