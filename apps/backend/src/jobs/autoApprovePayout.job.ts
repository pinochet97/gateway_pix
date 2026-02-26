import { getPool, logger } from '../config';
import { payoutService } from '../core/payout.service';
import { auditService } from '../core/audit.service';

/**
 * Job: Auto-Aprovação de Payouts
 * 
 * Regra de negócio:
 * - Clientes N3 (recorrentes): payouts até R$ 500,00 são aprovados automaticamente
 * - Clientes N2 (validados): payouts até R$ 200,00 são aprovados automaticamente
 * - Clientes N1 (novos): NUNCA auto-aprovados (sempre manual)
 * 
 * Critérios adicionais de segurança:
 * - Cliente deve estar ACTIVE
 * - KYC deve estar APPROVED (não APPROVED_LIMITED)
 * - Máximo de 3 auto-aprovações por dia por cliente
 * - Payout deve estar em status REQUESTED há pelo menos 5 minutos (evita race condition)
 * 
 * Payouts que não atendem aos critérios permanecem como REQUESTED
 * para aprovação manual pelo admin.
 */

// Limites de auto-aprovação em centavos por nível
const AUTO_APPROVE_LIMITS: Record<string, number> = {
  N3: 50000,  // R$ 500,00
  N2: 20000,  // R$ 200,00
  N1: 0,      // Nunca auto-aprovar
};

const MAX_AUTO_APPROVALS_PER_DAY = 3;
const MIN_WAIT_MINUTES = 5; // Payout deve ter pelo menos 5 min

export async function autoApprovePayoutJob(): Promise<void> {
  const pool = getPool();

  try {
    // Buscar payouts pendentes elegíveis para auto-aprovação
    const result = await pool.query(`
      SELECT 
        p.id AS payout_id,
        p.client_id,
        p.amount,
        p.created_at AS payout_created_at,
        c.level AS client_level,
        c.status AS client_status,
        c.kyc_status
      FROM payouts p
      JOIN clients c ON c.id = p.client_id
      WHERE p.status = 'REQUESTED'
        AND c.status = 'ACTIVE'
        AND c.kyc_status = 'APPROVED'
        AND p.created_at < NOW() - INTERVAL '${MIN_WAIT_MINUTES} minutes'
      ORDER BY p.created_at ASC
    `);

    if (result.rows.length === 0) {
      logger.debug('Auto-approve payout job: no eligible payouts');
      return;
    }

    let approved = 0;
    let skipped = 0;

    for (const row of result.rows) {
      const clientLevel = row.client_level as string;
      const autoApproveLimit = AUTO_APPROVE_LIMITS[clientLevel] ?? 0;
      const amount = parseInt(row.amount);

      // Verificar se o valor está dentro do limite de auto-aprovação
      if (amount > autoApproveLimit || autoApproveLimit === 0) {
        skipped++;
        continue;
      }

      // Verificar quantos payouts já foram auto-aprovados hoje para este cliente
      const todayCount = await pool.query(`
        SELECT COUNT(*) as count FROM audit_log
        WHERE action = 'payout.auto_approve'
          AND details->>'clientId' = $1
          AND created_at >= CURRENT_DATE
      `, [row.client_id]);

      if (parseInt(todayCount.rows[0].count) >= MAX_AUTO_APPROVALS_PER_DAY) {
        logger.info({
          payoutId: row.payout_id,
          clientId: row.client_id,
        }, 'Auto-approve skipped: daily limit reached');
        skipped++;
        continue;
      }

      try {
        // Processar o payout (enviar ao PSP)
        await payoutService.process(row.payout_id);

        // Registrar no audit log
        await auditService.log({
          actorType: 'job',
          action: 'payout.auto_approve',
          resourceType: 'payout',
          resourceId: row.payout_id,
          details: {
            clientId: row.client_id,
            clientLevel,
            amount,
            autoApproveLimit,
            reason: `Auto-aprovado: ${clientLevel} <= R$ ${(autoApproveLimit / 100).toFixed(2)}`,
          },
        });

        approved++;
        logger.info({
          payoutId: row.payout_id,
          clientId: row.client_id,
          amount,
          clientLevel,
        }, 'Payout auto-approved');

      } catch (error) {
        logger.error({
          payoutId: row.payout_id,
          clientId: row.client_id,
          error,
        }, 'Failed to auto-approve payout');
      }
    }

    logger.info({
      total: result.rows.length,
      approved,
      skipped,
    }, `Auto-approve payout job completed: ${approved} approved, ${skipped} skipped`);

  } catch (error) {
    logger.error({ error }, 'Auto-approve payout job failed');
    throw error;
  }
}
