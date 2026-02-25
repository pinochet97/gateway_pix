import type { Request, Response } from 'express';
import { getPool } from '../../config/database';
import { sendSuccess } from '../../shared/response';

export async function getDashboardStats(req: Request, res: Response) {
  const pool = getPool();

  const [clientsRes, chargesRes, payoutsRes, ledgerRes] = await Promise.all([
    pool.query(`
      SELECT
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'ACTIVE') as active,
        COUNT(*) FILTER (WHERE kyc_status = 'PENDING') as pending_kyc
      FROM clients
    `),
    pool.query(`
      SELECT
        COUNT(*) as total,
        COALESCE(SUM(amount) FILTER (WHERE status = 'PAID'), 0) as paid_amount,
        COUNT(*) FILTER (WHERE status = 'PAID') as paid_count,
        COUNT(*) FILTER (WHERE status = 'CREATED') as pending_count
      FROM charges
    `),
    pool.query(`
      SELECT
        COUNT(*) as total,
        COALESCE(SUM(amount) FILTER (WHERE status = 'SUCCESS'), 0) as success_amount,
        COUNT(*) FILTER (WHERE status = 'SUCCESS') as success_count,
        COUNT(*) FILTER (WHERE status = 'FAILED') as failed_count,
        COUNT(*) FILTER (WHERE status = 'PROCESSING') as processing_count
      FROM payouts
    `),
    pool.query(`
      SELECT
        COALESCE(SUM(CASE WHEN type IN ('CREDIT_AVAILABLE', 'RELEASE_HOLD', 'REFUND', 'ADJUSTMENT')
          AND status = 'CONFIRMED' THEN amount ELSE 0 END), 0)
        -
        COALESCE(SUM(CASE WHEN type IN ('DEBIT_AVAILABLE', 'HOLD', 'FEE')
          AND status = 'CONFIRMED' THEN ABS(amount) ELSE 0 END), 0) AS total_available,
        COALESCE(SUM(CASE WHEN type = 'CREDIT_PENDING'
          AND status = 'CONFIRMED' THEN amount ELSE 0 END), 0)
        -
        COALESCE(SUM(CASE WHEN type = 'DEBIT_PENDING'
          AND status = 'CONFIRMED' THEN ABS(amount) ELSE 0 END), 0) AS total_pending
      FROM ledger_entries
      WHERE status != 'REVERSED'
    `),
  ]);

  const stats = {
    clients: {
      total: parseInt(clientsRes.rows[0].total),
      active: parseInt(clientsRes.rows[0].active),
      pendingKYC: parseInt(clientsRes.rows[0].pending_kyc),
    },
    charges: {
      total: parseInt(chargesRes.rows[0].total),
      paidAmount: parseInt(chargesRes.rows[0].paid_amount),
      paidCount: parseInt(chargesRes.rows[0].paid_count),
      pendingCount: parseInt(chargesRes.rows[0].pending_count),
    },
    payouts: {
      total: parseInt(payoutsRes.rows[0].total),
      successAmount: parseInt(payoutsRes.rows[0].success_amount),
      successCount: parseInt(payoutsRes.rows[0].success_count),
      failedCount: parseInt(payoutsRes.rows[0].failed_count),
      processingCount: parseInt(payoutsRes.rows[0].processing_count),
    },
    ledger: {
      totalAvailable: parseInt(ledgerRes.rows[0].total_available),
      totalPending: parseInt(ledgerRes.rows[0].total_pending),
    },
  };

  return sendSuccess(res, stats);
}
