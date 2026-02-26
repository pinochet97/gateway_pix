import { getPool, logger } from '../config';
import { ledgerService } from '../core/ledger.service';
import { auditService } from '../core/audit.service';

/**
 * Job: Liberação de Saldo (Balance Release)
 * 
 * Regra de negócio:
 * - Clientes N1 (novos): saldo fica pendente por D+2 (48h)
 * - Clientes N2 (validados): saldo fica pendente por D+1 (24h)
 * - Clientes N3 (recorrentes): saldo fica pendente por D+0 (liberação imediata, mas com 1h de margem)
 * 
 * O job busca todos os lançamentos CREDIT_PENDING que já passaram do prazo
 * de retenção e cria os lançamentos correspondentes:
 * 1. DEBIT_PENDING (remove do pendente)
 * 2. CREDIT_AVAILABLE (adiciona ao disponível)
 * 
 * Isso garante que o ledger permanece append-only e auditável.
 */

// Prazo de retenção em horas por nível de cliente
const RETENTION_HOURS: Record<string, number> = {
  N1: 48,  // D+2
  N2: 24,  // D+1
  N3: 1,   // Quase imediato (1h de margem de segurança)
};

export async function balanceReleaseJob(): Promise<void> {
  const pool = getPool();

  try {
    // Buscar todos os CREDIT_PENDING que ainda não foram liberados
    // Um CREDIT_PENDING é considerado "não liberado" se não existe um
    // DEBIT_PENDING correspondente com a mesma reference_id
    const result = await pool.query(`
      SELECT 
        le.id AS entry_id,
        le.client_id,
        le.amount,
        le.reference_type,
        le.reference_id,
        le.created_at AS credited_at,
        c.level AS client_level,
        c.status AS client_status
      FROM ledger_entries le
      JOIN clients c ON c.id = le.client_id
      WHERE le.type = 'CREDIT_PENDING'
        AND le.status = 'CONFIRMED'
        AND c.status = 'ACTIVE'
        AND NOT EXISTS (
          SELECT 1 FROM ledger_entries le2
          WHERE le2.client_id = le.client_id
            AND le2.type = 'DEBIT_PENDING'
            AND le2.reference_id = le.reference_id
            AND le2.reference_type = le.reference_type
            AND le2.status = 'CONFIRMED'
        )
      ORDER BY le.created_at ASC
    `);

    if (result.rows.length === 0) {
      logger.debug('Balance release job: no pending entries to release');
      return;
    }

    let released = 0;
    let skipped = 0;

    for (const row of result.rows) {
      const clientLevel = row.client_level as string;
      const retentionHours = RETENTION_HOURS[clientLevel] ?? 48; // Default: D+2

      const creditedAt = new Date(row.credited_at);
      const releaseAt = new Date(creditedAt.getTime() + retentionHours * 60 * 60 * 1000);
      const now = new Date();

      // Ainda não passou o prazo de retenção
      if (now < releaseAt) {
        skipped++;
        continue;
      }

      // Cliente bloqueado/suspenso: não liberar
      if (row.client_status !== 'ACTIVE') {
        skipped++;
        continue;
      }

      const amount = Math.abs(parseInt(row.amount));

      try {
        // 1. Debitar do pendente
        await ledgerService.debitPending({
          clientId: row.client_id,
          amount,
          referenceType: row.reference_type,
          referenceId: row.reference_id,
          description: `Liberação automática - Retenção ${retentionHours}h (${clientLevel})`,
        });

        // 2. Creditar no disponível
        await ledgerService.creditAvailable({
          clientId: row.client_id,
          amount,
          referenceType: row.reference_type,
          referenceId: row.reference_id,
          description: `Saldo liberado - Retenção ${retentionHours}h (${clientLevel})`,
        });

        // 3. Registrar no audit log
        await auditService.log({
          actorType: 'job',
          action: 'balance.release',
          resourceType: 'ledger',
          resourceId: row.entry_id,
          details: {
            clientId: row.client_id,
            clientLevel,
            amount,
            retentionHours,
            creditedAt: row.credited_at,
            releasedAt: now.toISOString(),
          },
        });

        released++;
      } catch (error) {
        logger.error({
          entryId: row.entry_id,
          clientId: row.client_id,
          error,
        }, 'Failed to release balance for entry');
      }
    }

    logger.info({
      total: result.rows.length,
      released,
      skipped,
    }, `Balance release job completed: ${released} released, ${skipped} skipped`);

  } catch (error) {
    logger.error({ error }, 'Balance release job failed');
    throw error;
  }
}
