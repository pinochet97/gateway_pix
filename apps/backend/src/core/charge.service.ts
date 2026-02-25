import { getPool, logger } from '../config';
import { NotFoundError, AppError, IdempotencyError } from '../shared/errors';
import { ProviderAdapter } from '../adapters/ProviderAdapter';
import { MockProviderAdapter } from '../adapters/MockProviderAdapter';
import { ledgerService } from './ledger.service';
import { auditService } from './audit.service';

const providerAdapter: ProviderAdapter = new MockProviderAdapter();

export interface CreateChargeInput {
  clientId: string;
  amount: number;
  description?: string;
  expiresInSeconds?: number;
  idempotencyKey: string;
  payerName?: string;
  payerCpf?: string;
  payerCnpj?: string;
  externalReference?: string;
}

export interface Charge {
  id: string;
  clientId: string;
  amount: number;
  description?: string;
  status: string;
  idempotencyKey: string;
  providerChargeId?: string;
  qrCodeBase64?: string;
  qrCodeText?: string;
  expiresAt: string;
  paidAt?: string;
  paidAmount?: number;
  createdAt: string;
}

export class ChargeService {

  async create(input: CreateChargeInput): Promise<Charge> {
    const pool = getPool();

    // Idempotency check
    const existing = await pool.query('SELECT * FROM charges WHERE idempotency_key = $1', [input.idempotencyKey]);
    if (existing.rows.length > 0) {
      return this.mapRow(existing.rows[0]);
    }

    // Validate client
    const clientResult = await pool.query('SELECT id, status, level FROM clients WHERE id = $1', [input.clientId]);
    if (clientResult.rows.length === 0) throw new NotFoundError('Client');
    const client = clientResult.rows[0];
    if (client.status !== 'ACTIVE') throw new AppError('Client is not active', 400, 'CLIENT_NOT_ACTIVE');

    // Validate limits
    await this.validateLimits(input.clientId, input.amount);

    const expiresInSeconds = input.expiresInSeconds || 3600;

    // Create charge via provider
    const providerResult = await providerAdapter.createCharge({
      idempotencyKey: input.idempotencyKey,
      amount: input.amount,
      description: input.description || 'Pix Cobrança',
      expiresInSeconds,
      payer: {
        name: input.payerName,
        cpf: input.payerCpf,
        cnpj: input.payerCnpj,
      },
    });

    const result = await pool.query(`
      INSERT INTO charges (
        client_id, idempotency_key, amount, description, status,
        provider_charge_id, qr_code_base64, qr_code_text,
        payer_name, payer_cpf, payer_cnpj,
        expires_at, external_reference
      ) VALUES ($1, $2, $3, $4, 'CREATED', $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *
    `, [
      input.clientId, input.idempotencyKey, input.amount, input.description || null,
      providerResult.providerChargeId, providerResult.qrCodeBase64, providerResult.qrCodeText,
      input.payerName || null, input.payerCpf || null, input.payerCnpj || null,
      providerResult.expiresAt, input.externalReference || null,
    ]);

    // Update daily counters
    await pool.query(`
      UPDATE client_limits SET
        daily_charge_used = daily_charge_used + $1,
        daily_charge_count = daily_charge_count + 1,
        updated_at = NOW()
      WHERE client_id = $2
    `, [input.amount, input.clientId]);

    logger.info({ chargeId: result.rows[0].id, clientId: input.clientId, amount: input.amount }, 'Charge created');
    return this.mapRow(result.rows[0]);
  }

  async getById(id: string): Promise<Charge> {
    const pool = getPool();
    const result = await pool.query('SELECT * FROM charges WHERE id = $1', [id]);
    if (result.rows.length === 0) throw new NotFoundError('Charge');
    return this.mapRow(result.rows[0]);
  }

  async list(options: {
    clientId?: string; status?: string; page?: number; perPage?: number;
  } = {}): Promise<{ charges: Charge[]; total: number }> {
    const pool = getPool();
    const page = options.page || 1;
    const perPage = options.perPage || 20;
    const offset = (page - 1) * perPage;

    let where = 'WHERE 1=1';
    const params: (string | number)[] = [];
    let idx = 1;

    if (options.clientId) { where += ` AND client_id = $${idx}`; params.push(options.clientId); idx++; }
    if (options.status) { where += ` AND status = $${idx}`; params.push(options.status); idx++; }

    const countResult = await pool.query(`SELECT COUNT(*) as total FROM charges ${where}`, params);
    const result = await pool.query(
      `SELECT * FROM charges ${where} ORDER BY created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, perPage, offset]
    );

    return {
      charges: result.rows.map(this.mapRow),
      total: parseInt(countResult.rows[0].total),
    };
  }

  /**
   * Confirma pagamento de uma cobrança (chamado via webhook ou consulta).
   * Credita o ledger do cliente.
   */
  async confirmPayment(chargeId: string, paidAmount?: number): Promise<Charge> {
    const pool = getPool();
    const client = await pool.connect();
    let chargeData: Record<string, unknown> | null = null;
    let finalAmount = 0;

    try {
      await client.query('BEGIN');

      const chargeResult = await client.query(
        'SELECT * FROM charges WHERE id = $1 FOR UPDATE',
        [chargeId]
      );
      if (chargeResult.rows.length === 0) throw new NotFoundError('Charge');

      const charge = chargeResult.rows[0];
      if (charge.status === 'PAID') {
        await client.query('COMMIT');
        return this.mapRow(charge); // Already paid, idempotent
      }
      if (charge.status !== 'CREATED') {
        throw new AppError(`Cannot confirm payment for charge in status ${charge.status}`, 400, 'INVALID_STATUS');
      }

      finalAmount = paidAmount || parseInt(charge.amount);
      chargeData = charge;

      await client.query(`
        UPDATE charges SET status = 'PAID', paid_at = NOW(), paid_amount = $1, updated_at = NOW()
        WHERE id = $2
      `, [finalAmount, chargeId]);

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }

    // Credit ledger AFTER releasing the charge transaction connection
    if (chargeData) {
      try {
        await ledgerService.creditPending({
          clientId: chargeData.client_id as string,
          amount: finalAmount,
          referenceType: 'charge',
          referenceId: chargeId,
          description: `Pagamento Pix recebido - Cobrança ${chargeId}`,
        });
        logger.info({ chargeId, clientId: chargeData.client_id, amount: finalAmount }, 'Charge payment confirmed and ledger credited');
      } catch (ledgerError) {
        logger.error({ chargeId, error: ledgerError }, 'Failed to credit ledger after payment confirmation');
      }
    }

    return this.getById(chargeId);
  }

  async handleWebhook(payload: unknown): Promise<Charge> {
    const webhookData = await providerAdapter.handleChargeWebhook(payload);

    const pool = getPool();
    const result = await pool.query(
      'SELECT id FROM charges WHERE provider_charge_id = $1',
      [webhookData.providerChargeId]
    );

    if (result.rows.length === 0) {
      logger.warn({ providerChargeId: webhookData.providerChargeId }, 'Webhook for unknown charge');
      throw new NotFoundError('Charge');
    }

    if (webhookData.status === 'PAID') {
      return this.confirmPayment(result.rows[0].id, webhookData.paidAmount);
    }

    return this.getById(result.rows[0].id);
  }

  private async validateLimits(clientId: string, amount: number): Promise<void> {
    const pool = getPool();
    const limitsResult = await pool.query('SELECT * FROM client_limits WHERE client_id = $1', [clientId]);

    if (limitsResult.rows.length === 0) return;

    const limits = limitsResult.rows[0];

    // Reset daily counters if needed
    const lastReset = new Date(limits.last_reset_at);
    const now = new Date();
    if (lastReset.toDateString() !== now.toDateString()) {
      await pool.query(`
        UPDATE client_limits SET daily_charge_used = 0, daily_payout_used = 0,
        daily_charge_count = 0, daily_payout_count = 0, last_reset_at = NOW(), updated_at = NOW()
        WHERE client_id = $1
      `, [clientId]);
      limits.daily_charge_used = 0;
      limits.daily_charge_count = 0;
    }

    if (amount > parseInt(limits.single_charge_limit)) {
      throw new AppError('Amount exceeds single charge limit', 400, 'LIMIT_EXCEEDED');
    }

    if (parseInt(limits.daily_charge_used) + amount > parseInt(limits.daily_charge_limit)) {
      throw new AppError('Daily charge limit exceeded', 400, 'DAILY_LIMIT_EXCEEDED');
    }
  }

  private mapRow(row: Record<string, unknown>): Charge {
    return {
      id: row.id as string,
      clientId: row.client_id as string,
      amount: parseInt(row.amount as string),
      description: row.description as string | undefined,
      status: row.status as string,
      idempotencyKey: row.idempotency_key as string,
      providerChargeId: row.provider_charge_id as string | undefined,
      qrCodeBase64: row.qr_code_base64 as string | undefined,
      qrCodeText: row.qr_code_text as string | undefined,
      expiresAt: (row.expires_at as Date)?.toISOString?.() || row.expires_at as string,
      paidAt: row.paid_at ? (row.paid_at as Date).toISOString() : undefined,
      paidAmount: row.paid_amount ? parseInt(row.paid_amount as string) : undefined,
      createdAt: (row.created_at as Date)?.toISOString?.() || row.created_at as string,
    };
  }
}

export const chargeService = new ChargeService();
