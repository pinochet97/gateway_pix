import { getPool, logger } from '../config';
import { NotFoundError, AppError } from '../shared/errors';
import { ProviderAdapter } from '../adapters/ProviderAdapter';
import { MockProviderAdapter } from '../adapters/MockProviderAdapter';
import { ledgerService } from './ledger.service';
import { auditService } from './audit.service';

const providerAdapter: ProviderAdapter = new MockProviderAdapter();

export interface CreatePayoutInput {
  clientId: string;
  amount: number;
  pixKeyType: string;
  pixKey: string;
  description?: string;
  idempotencyKey: string;
  externalReference?: string;
}

export interface Payout {
  id: string;
  clientId: string;
  amount: number;
  pixKeyType: string;
  pixKey: string;
  description?: string;
  status: string;
  idempotencyKey: string;
  providerPayoutId?: string;
  completedAt?: string;
  failedAt?: string;
  failureReason?: string;
  createdAt: string;
}

export class PayoutService {

  async create(input: CreatePayoutInput): Promise<Payout> {
    const pool = getPool();

    // Idempotency check
    const existing = await pool.query('SELECT * FROM payouts WHERE idempotency_key = $1', [input.idempotencyKey]);
    if (existing.rows.length > 0) {
      return this.mapRow(existing.rows[0]);
    }

    // Validate client
    const clientResult = await pool.query('SELECT id, status FROM clients WHERE id = $1', [input.clientId]);
    if (clientResult.rows.length === 0) throw new NotFoundError('Client');
    if (clientResult.rows[0].status !== 'ACTIVE') throw new AppError('Client is not active', 400, 'CLIENT_NOT_ACTIVE');

    // Validate limits
    await this.validateLimits(input.clientId, input.amount);

    // Validate balance
    const balance = await ledgerService.getBalance(input.clientId);
    if (balance.available < input.amount) {
      throw new AppError('Insufficient balance', 400, 'INSUFFICIENT_BALANCE');
    }

    // Create hold on balance
    await ledgerService.createHold({
      clientId: input.clientId,
      amount: input.amount,
      referenceType: 'payout',
      description: `Hold para Pix Payout`,
    });

    // Create hold record
    await pool.query(`
      INSERT INTO holds (client_id, amount, reason, status, reference_type, description)
      VALUES ($1, $2, 'PAYOUT_PROCESSING', 'ACTIVE', 'payout', 'Hold para processamento de payout')
    `, [input.clientId, input.amount]);

    const result = await pool.query(`
      INSERT INTO payouts (
        client_id, idempotency_key, amount, pix_key_type, pix_key,
        description, status, external_reference
      ) VALUES ($1, $2, $3, $4, $5, $6, 'REQUESTED', $7)
      RETURNING *
    `, [
      input.clientId, input.idempotencyKey, input.amount,
      input.pixKeyType, input.pixKey, input.description || null,
      input.externalReference || null,
    ]);

    // Update daily counters
    await pool.query(`
      UPDATE client_limits SET
        daily_payout_used = daily_payout_used + $1,
        daily_payout_count = daily_payout_count + 1,
        updated_at = NOW()
      WHERE client_id = $2
    `, [input.amount, input.clientId]);

    logger.info({ payoutId: result.rows[0].id, clientId: input.clientId, amount: input.amount }, 'Payout created');
    return this.mapRow(result.rows[0]);
  }

  async process(payoutId: string): Promise<Payout> {
    const pool = getPool();
    const dbClient = await pool.connect();

    try {
      await dbClient.query('BEGIN');

      const payoutResult = await dbClient.query('SELECT * FROM payouts WHERE id = $1 FOR UPDATE', [payoutId]);
      if (payoutResult.rows.length === 0) throw new NotFoundError('Payout');

      const payout = payoutResult.rows[0];
      if (payout.status !== 'REQUESTED' && payout.status !== 'VALIDATED') {
        throw new AppError(`Cannot process payout in status ${payout.status}`, 400, 'INVALID_STATUS');
      }

      // Send to provider
      const providerResult = await providerAdapter.createPayout({
        idempotencyKey: payout.idempotency_key,
        amount: parseInt(payout.amount),
        pixKeyType: payout.pix_key_type,
        pixKey: payout.pix_key,
        description: payout.description,
      });

      await dbClient.query(`
        UPDATE payouts SET
          status = 'PROCESSING', provider_payout_id = $1, processing_at = NOW(), updated_at = NOW()
        WHERE id = $2
      `, [providerResult.providerPayoutId, payoutId]);

      await dbClient.query('COMMIT');

      logger.info({ payoutId, providerPayoutId: providerResult.providerPayoutId }, 'Payout sent to provider');
      return this.getById(payoutId);
    } catch (error) {
      await dbClient.query('ROLLBACK');
      throw error;
    } finally {
      dbClient.release();
    }
  }

  async confirmSuccess(payoutId: string): Promise<Payout> {
    const pool = getPool();
    const dbClient = await pool.connect();

    try {
      await dbClient.query('BEGIN');

      const payoutResult = await dbClient.query('SELECT * FROM payouts WHERE id = $1 FOR UPDATE', [payoutId]);
      if (payoutResult.rows.length === 0) throw new NotFoundError('Payout');

      const payout = payoutResult.rows[0];
      if (payout.status === 'SUCCESS') {
        await dbClient.query('COMMIT');
        return this.mapRow(payout);
      }
      if (payout.status !== 'PROCESSING') {
        throw new AppError(`Cannot confirm payout in status ${payout.status}`, 400, 'INVALID_STATUS');
      }

      await dbClient.query(`
        UPDATE payouts SET status = 'SUCCESS', completed_at = NOW(), updated_at = NOW() WHERE id = $1
      `, [payoutId]);

      // Release hold and debit available
      await dbClient.query(`
        UPDATE holds SET status = 'RELEASED', released_at = NOW(), updated_at = NOW()
        WHERE client_id = $1 AND reference_type = 'payout' AND status = 'ACTIVE'
        ORDER BY created_at DESC LIMIT 1
      `, [payout.client_id]);

      await dbClient.query('COMMIT');

      // Ledger: release hold + debit
      await ledgerService.releaseHold({
        clientId: payout.client_id,
        amount: parseInt(payout.amount),
        referenceType: 'payout',
        referenceId: payoutId,
        description: `Liberação de hold - Payout ${payoutId}`,
      });

      await ledgerService.debitAvailable({
        clientId: payout.client_id,
        amount: parseInt(payout.amount),
        referenceType: 'payout',
        referenceId: payoutId,
        description: `Débito Pix Payout - ${payoutId}`,
      });

      logger.info({ payoutId, clientId: payout.client_id }, 'Payout confirmed success');
      return this.getById(payoutId);
    } catch (error) {
      await dbClient.query('ROLLBACK');
      throw error;
    } finally {
      dbClient.release();
    }
  }

  async confirmFailure(payoutId: string, reason: string): Promise<Payout> {
    const pool = getPool();
    const dbClient = await pool.connect();

    try {
      await dbClient.query('BEGIN');

      const payoutResult = await dbClient.query('SELECT * FROM payouts WHERE id = $1 FOR UPDATE', [payoutId]);
      if (payoutResult.rows.length === 0) throw new NotFoundError('Payout');

      const payout = payoutResult.rows[0];

      await dbClient.query(`
        UPDATE payouts SET status = 'FAILED', failed_at = NOW(), failure_reason = $1, updated_at = NOW()
        WHERE id = $2
      `, [reason, payoutId]);

      // Release hold (return balance)
      await dbClient.query(`
        UPDATE holds SET status = 'RELEASED', released_at = NOW(), updated_at = NOW()
        WHERE client_id = $1 AND reference_type = 'payout' AND status = 'ACTIVE'
        ORDER BY created_at DESC LIMIT 1
      `, [payout.client_id]);

      await dbClient.query('COMMIT');

      // Ledger: release hold (no debit since it failed)
      await ledgerService.releaseHold({
        clientId: payout.client_id,
        amount: parseInt(payout.amount),
        referenceType: 'payout',
        referenceId: payoutId,
        description: `Liberação de hold (falha) - Payout ${payoutId}`,
      });

      logger.info({ payoutId, reason }, 'Payout confirmed failure, hold released');
      return this.getById(payoutId);
    } catch (error) {
      await dbClient.query('ROLLBACK');
      throw error;
    } finally {
      dbClient.release();
    }
  }

  async getById(id: string): Promise<Payout> {
    const pool = getPool();
    const result = await pool.query('SELECT * FROM payouts WHERE id = $1', [id]);
    if (result.rows.length === 0) throw new NotFoundError('Payout');
    return this.mapRow(result.rows[0]);
  }

  async list(options: {
    clientId?: string; status?: string; page?: number; perPage?: number;
  } = {}): Promise<{ payouts: Payout[]; total: number }> {
    const pool = getPool();
    const page = options.page || 1;
    const perPage = options.perPage || 20;
    const offset = (page - 1) * perPage;

    let where = 'WHERE 1=1';
    const params: (string | number)[] = [];
    let idx = 1;

    if (options.clientId) { where += ` AND client_id = $${idx}`; params.push(options.clientId); idx++; }
    if (options.status) { where += ` AND status = $${idx}`; params.push(options.status); idx++; }

    const countResult = await pool.query(`SELECT COUNT(*) as total FROM payouts ${where}`, params);
    const result = await pool.query(
      `SELECT * FROM payouts ${where} ORDER BY created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, perPage, offset]
    );

    return {
      payouts: result.rows.map(this.mapRow),
      total: parseInt(countResult.rows[0].total),
    };
  }

  async handleWebhook(payload: unknown): Promise<Payout> {
    const webhookData = await providerAdapter.handlePayoutWebhook(payload);
    const pool = getPool();
    const result = await pool.query('SELECT id FROM payouts WHERE provider_payout_id = $1', [webhookData.providerPayoutId]);
    if (result.rows.length === 0) throw new NotFoundError('Payout');

    if (webhookData.status === 'SUCCESS') {
      return this.confirmSuccess(result.rows[0].id);
    } else if (webhookData.status === 'FAILED') {
      return this.confirmFailure(result.rows[0].id, webhookData.failureReason || 'Provider failure');
    }

    return this.getById(result.rows[0].id);
  }

  private async validateLimits(clientId: string, amount: number): Promise<void> {
    const pool = getPool();
    const limitsResult = await pool.query('SELECT * FROM client_limits WHERE client_id = $1', [clientId]);
    if (limitsResult.rows.length === 0) return;

    const limits = limitsResult.rows[0];

    const lastReset = new Date(limits.last_reset_at);
    const now = new Date();
    if (lastReset.toDateString() !== now.toDateString()) {
      await pool.query(`
        UPDATE client_limits SET daily_charge_used = 0, daily_payout_used = 0,
        daily_charge_count = 0, daily_payout_count = 0, last_reset_at = NOW(), updated_at = NOW()
        WHERE client_id = $1
      `, [clientId]);
      limits.daily_payout_used = 0;
    }

    if (amount > parseInt(limits.single_payout_limit)) {
      throw new AppError('Amount exceeds single payout limit', 400, 'LIMIT_EXCEEDED');
    }

    if (parseInt(limits.daily_payout_used) + amount > parseInt(limits.daily_payout_limit)) {
      throw new AppError('Daily payout limit exceeded', 400, 'DAILY_LIMIT_EXCEEDED');
    }
  }

  private mapRow(row: Record<string, unknown>): Payout {
    return {
      id: row.id as string,
      clientId: row.client_id as string,
      amount: parseInt(row.amount as string),
      pixKeyType: row.pix_key_type as string,
      pixKey: row.pix_key as string,
      description: row.description as string | undefined,
      status: row.status as string,
      idempotencyKey: row.idempotency_key as string,
      providerPayoutId: row.provider_payout_id as string | undefined,
      completedAt: row.completed_at ? (row.completed_at as Date).toISOString() : undefined,
      failedAt: row.failed_at ? (row.failed_at as Date).toISOString() : undefined,
      failureReason: row.failure_reason as string | undefined,
      createdAt: (row.created_at as Date)?.toISOString?.() || row.created_at as string,
    };
  }
}

export const payoutService = new PayoutService();
