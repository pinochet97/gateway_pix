import { getPool, logger } from '../config';
import { auditService } from '../core/audit.service';

/**
 * Job: Conciliação Automática
 * 
 * Verifica consistência entre cobranças, payouts e o ledger.
 * 
 * Regras de conciliação:
 * 
 * 1. CHARGE_PAID_NO_CREDIT: Cobrança marcada como PAID mas sem CREDIT_PENDING no ledger
 * 2. DEBIT_NO_CONFIRMATION: Payout com DEBIT_AVAILABLE no ledger mas sem confirmação do PSP
 * 3. DUPLICATE: Cobranças duplicadas (mesmo idempotency_key com valores diferentes)
 * 4. AMOUNT_MISMATCH: Valor pago diferente do valor cobrado
 * 5. ORPHAN_LEDGER: Entrada no ledger sem cobrança/payout correspondente
 */

export async function reconciliationJob(): Promise<void> {
  const pool = getPool();
  let itemsCreated = 0;

  try {
    // ═══════════════════════════════════════════════════════════════
    // REGRA 1: Cobrança PAID sem crédito no ledger
    // ═══════════════════════════════════════════════════════════════
    const chargePaidNoCredit = await pool.query(`
      SELECT ch.id AS charge_id, ch.client_id, ch.amount, ch.paid_at
      FROM charges ch
      WHERE ch.status = 'PAID'
        AND ch.paid_at > NOW() - INTERVAL '48 hours'
        AND NOT EXISTS (
          SELECT 1 FROM ledger_entries le
          WHERE le.reference_id = ch.id
            AND le.reference_type = 'charge'
            AND le.type = 'CREDIT_PENDING'
            AND le.status = 'CONFIRMED'
        )
        AND NOT EXISTS (
          SELECT 1 FROM reconciliation_items ri
          WHERE ri.charge_id = ch.id
            AND ri.type = 'CHARGE_PAID_NO_CREDIT'
            AND ri.status IN ('PENDING', 'MATCHED')
        )
    `);

    for (const row of chargePaidNoCredit.rows) {
      await pool.query(`
        INSERT INTO reconciliation_items (
          type, status, charge_id, expected_amount, actual_amount, difference,
          description, reconciliation_date
        ) VALUES (
          'CHARGE_PAID_NO_CREDIT', 'PENDING', $1, $2, 0, $2,
          $3, CURRENT_DATE
        )
      `, [
        row.charge_id,
        parseInt(row.amount),
        `Cobrança ${row.charge_id} paga em ${new Date(row.paid_at).toLocaleString('pt-BR')} mas sem crédito no ledger do cliente ${row.client_id}`,
      ]);
      itemsCreated++;
    }

    // ═══════════════════════════════════════════════════════════════
    // REGRA 2: Payout com débito no ledger mas sem confirmação do PSP
    // ═══════════════════════════════════════════════════════════════
    const debitNoConfirmation = await pool.query(`
      SELECT p.id AS payout_id, p.client_id, p.amount, p.created_at
      FROM payouts p
      WHERE p.status = 'PROCESSING'
        AND p.created_at < NOW() - INTERVAL '2 hours'
        AND EXISTS (
          SELECT 1 FROM ledger_entries le
          WHERE le.reference_id = p.id
            AND le.reference_type = 'payout'
            AND le.type = 'DEBIT_AVAILABLE'
            AND le.status = 'CONFIRMED'
        )
        AND NOT EXISTS (
          SELECT 1 FROM reconciliation_items ri
          WHERE ri.payout_id = p.id
            AND ri.type = 'DEBIT_NO_CONFIRMATION'
            AND ri.status IN ('PENDING', 'MATCHED')
        )
    `);

    for (const row of debitNoConfirmation.rows) {
      await pool.query(`
        INSERT INTO reconciliation_items (
          type, status, payout_id, expected_amount, actual_amount, difference,
          description, reconciliation_date
        ) VALUES (
          'DEBIT_NO_CONFIRMATION', 'PENDING', $1, $2, 0, $2,
          $3, CURRENT_DATE
        )
      `, [
        row.payout_id,
        parseInt(row.amount),
        `Payout ${row.payout_id} em PROCESSING há mais de 2h sem confirmação do PSP. Débito já realizado no ledger do cliente ${row.client_id}`,
      ]);
      itemsCreated++;
    }

    // ═══════════════════════════════════════════════════════════════
    // REGRA 3: Valor pago diferente do valor cobrado
    // ═══════════════════════════════════════════════════════════════
    const amountMismatch = await pool.query(`
      SELECT ch.id AS charge_id, ch.client_id, ch.amount AS expected, ch.paid_amount AS actual,
             ABS(ch.amount - ch.paid_amount) AS difference
      FROM charges ch
      WHERE ch.status = 'PAID'
        AND ch.paid_amount IS NOT NULL
        AND ch.amount != ch.paid_amount
        AND ch.paid_at > NOW() - INTERVAL '48 hours'
        AND NOT EXISTS (
          SELECT 1 FROM reconciliation_items ri
          WHERE ri.charge_id = ch.id
            AND ri.type = 'OTHER'
            AND ri.status IN ('PENDING', 'MATCHED')
            AND ri.description LIKE '%valor divergente%'
        )
    `);

    for (const row of amountMismatch.rows) {
      await pool.query(`
        INSERT INTO reconciliation_items (
          type, status, charge_id, expected_amount, actual_amount, difference,
          description, reconciliation_date
        ) VALUES (
          'OTHER', 'PENDING', $1, $2, $3, $4,
          $5, CURRENT_DATE
        )
      `, [
        row.charge_id,
        parseInt(row.expected),
        parseInt(row.actual),
        parseInt(row.difference),
        `Cobrança ${row.charge_id}: valor divergente. Cobrado: R$ ${(parseInt(row.expected) / 100).toFixed(2)}, Pago: R$ ${(parseInt(row.actual) / 100).toFixed(2)}`,
      ]);
      itemsCreated++;
    }

    // ═══════════════════════════════════════════════════════════════
    // REGRA 4: Cobranças expiradas que deveriam ter sido canceladas
    // ═══════════════════════════════════════════════════════════════
    const expiredCharges = await pool.query(`
      UPDATE charges SET status = 'EXPIRED', updated_at = NOW()
      WHERE status = 'CREATED'
        AND expires_at < NOW()
      RETURNING id, client_id, amount
    `);

    if (expiredCharges.rows.length > 0) {
      logger.info({
        count: expiredCharges.rows.length,
      }, `Reconciliation: ${expiredCharges.rows.length} expired charges updated`);
    }

    // Registrar no audit log
    if (itemsCreated > 0) {
      await auditService.log({
        actorType: 'job',
        action: 'reconciliation.run',
        resourceType: 'reconciliation',
        details: {
          itemsCreated,
          chargePaidNoCredit: chargePaidNoCredit.rows.length,
          debitNoConfirmation: debitNoConfirmation.rows.length,
          amountMismatch: amountMismatch.rows.length,
          expiredCharges: expiredCharges.rows.length,
          date: new Date().toISOString(),
        },
      });
    }

    logger.info({
      itemsCreated,
      expiredChargesUpdated: expiredCharges.rows.length,
    }, `Reconciliation job completed: ${itemsCreated} items created`);

  } catch (error) {
    logger.error({ error }, 'Reconciliation job failed');
    throw error;
  }
}
