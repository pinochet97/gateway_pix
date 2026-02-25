import { getPool, logger } from '../config';
import { AppError } from '../shared/errors';

export interface LedgerBalance {
  clientId: string;
  available: number;
  pending: number;
  total: number;
}

export interface CreateLedgerEntryInput {
  clientId: string;
  type?: string;
  amount: number;
  referenceType?: string;
  referenceId?: string;
  description?: string;
  metadata?: Record<string, unknown>;
}

export interface LedgerEntry {
  id: string;
  clientId: string;
  type: string;
  status: string;
  amount: number;
  balanceAvailable: number;
  balancePending: number;
  referenceType?: string;
  referenceId?: string;
  description?: string;
  createdAt: string;
}

/**
 * LedgerService - Serviço central do ledger append-only.
 *
 * Regras fundamentais:
 * 1. NUNCA editar lançamentos existentes
 * 2. Ajustes e estornos geram NOVOS lançamentos
 * 3. Saldo é derivado pela soma dos lançamentos
 * 4. Todas as operações são transacionais
 */
export class LedgerService {

  /**
   * Calcula o saldo atual de um cliente a partir dos lançamentos.
   */
  async getBalance(clientId: string): Promise<LedgerBalance> {
    const pool = getPool();

    const result = await pool.query(`
      SELECT
        COALESCE(SUM(CASE WHEN type IN ('CREDIT_AVAILABLE', 'RELEASE_HOLD', 'REFUND', 'ADJUSTMENT')
          AND status = 'CONFIRMED' THEN amount ELSE 0 END), 0)
        -
        COALESCE(SUM(CASE WHEN type IN ('DEBIT_AVAILABLE', 'HOLD', 'FEE')
          AND status = 'CONFIRMED' THEN ABS(amount) ELSE 0 END), 0)
        AS available,
        COALESCE(SUM(CASE WHEN type = 'CREDIT_PENDING'
          AND status = 'CONFIRMED' THEN amount ELSE 0 END), 0)
        -
        COALESCE(SUM(CASE WHEN type = 'DEBIT_PENDING'
          AND status = 'CONFIRMED' THEN ABS(amount) ELSE 0 END), 0)
        AS pending
      FROM ledger_entries
      WHERE client_id = $1 AND status != 'REVERSED'
    `, [clientId]);

    const available = parseInt(result.rows[0].available) || 0;
    const pending = parseInt(result.rows[0].pending) || 0;

    return {
      clientId,
      available,
      pending,
      total: available + pending,
    };
  }

  /**
   * Credita saldo pendente (ex: pagamento recebido aguardando hold D+1).
   */
  async creditPending(input: CreateLedgerEntryInput): Promise<LedgerEntry> {
    return this.createEntry({
      ...input,
      type: 'CREDIT_PENDING',
      amount: Math.abs(input.amount),
    });
  }

  /**
   * Move saldo de pendente para disponível (ex: hold expirou, liberação manual).
   */
  async creditAvailable(input: CreateLedgerEntryInput): Promise<LedgerEntry> {
    return this.createEntry({
      ...input,
      type: 'CREDIT_AVAILABLE',
      amount: Math.abs(input.amount),
    });
  }

  /**
   * Debita saldo disponível (ex: payout confirmado).
   */
  async debitAvailable(input: CreateLedgerEntryInput): Promise<LedgerEntry> {
    // Verify sufficient balance
    const balance = await this.getBalance(input.clientId);
    if (balance.available < Math.abs(input.amount)) {
      throw new AppError('Insufficient available balance', 400, 'INSUFFICIENT_BALANCE');
    }

    return this.createEntry({
      ...input,
      type: 'DEBIT_AVAILABLE',
      amount: -Math.abs(input.amount),
    });
  }

  /**
   * Debita saldo pendente.
   */
  async debitPending(input: CreateLedgerEntryInput): Promise<LedgerEntry> {
    return this.createEntry({
      ...input,
      type: 'DEBIT_PENDING',
      amount: -Math.abs(input.amount),
    });
  }

  /**
   * Cria um hold (reserva de saldo disponível).
   */
  async createHold(input: CreateLedgerEntryInput): Promise<LedgerEntry> {
    const balance = await this.getBalance(input.clientId);
    if (balance.available < Math.abs(input.amount)) {
      throw new AppError('Insufficient available balance for hold', 400, 'INSUFFICIENT_BALANCE');
    }

    return this.createEntry({
      ...input,
      type: 'HOLD',
      amount: -Math.abs(input.amount),
    });
  }

  /**
   * Libera um hold (devolve saldo ao disponível).
   */
  async releaseHold(input: CreateLedgerEntryInput): Promise<LedgerEntry> {
    return this.createEntry({
      ...input,
      type: 'RELEASE_HOLD',
      amount: Math.abs(input.amount),
    });
  }

  /**
   * Registra um estorno.
   */
  async refund(input: CreateLedgerEntryInput & { reversedEntryId?: string }): Promise<LedgerEntry> {
    return this.createEntry({
      ...input,
      type: 'REFUND',
      amount: Math.abs(input.amount),
    });
  }

  /**
   * Registra um ajuste manual (positivo ou negativo).
   */
  async adjustment(input: CreateLedgerEntryInput): Promise<LedgerEntry> {
    return this.createEntry({
      ...input,
      type: 'ADJUSTMENT',
    });
  }

  /**
   * Registra uma taxa.
   */
  async fee(input: CreateLedgerEntryInput): Promise<LedgerEntry> {
    return this.createEntry({
      ...input,
      type: 'FEE',
      amount: -Math.abs(input.amount),
    });
  }

  /**
   * Busca extrato de um cliente com paginação.
   */
  async getStatement(
    clientId: string,
    options: { page?: number; perPage?: number; startDate?: string; endDate?: string } = {}
  ): Promise<{ entries: LedgerEntry[]; total: number }> {
    const pool = getPool();
    const page = options.page || 1;
    const perPage = options.perPage || 50;
    const offset = (page - 1) * perPage;

    let whereClause = 'WHERE client_id = $1';
    const params: (string | number)[] = [clientId];
    let paramIndex = 2;

    if (options.startDate) {
      whereClause += ` AND created_at >= $${paramIndex}`;
      params.push(options.startDate);
      paramIndex++;
    }
    if (options.endDate) {
      whereClause += ` AND created_at <= $${paramIndex}`;
      params.push(options.endDate);
      paramIndex++;
    }

    const countResult = await pool.query(
      `SELECT COUNT(*) as total FROM ledger_entries ${whereClause}`,
      params
    );

    const result = await pool.query(
      `SELECT * FROM ledger_entries ${whereClause} ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, perPage, offset]
    );

    return {
      entries: result.rows.map(this.mapRow),
      total: parseInt(countResult.rows[0].total),
    };
  }

  /**
   * Cria um lançamento no ledger (operação atômica).
   */
  private async createEntry(input: CreateLedgerEntryInput & { reversedEntryId?: string }): Promise<LedgerEntry> {
    const pool = getPool();
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      // Use advisory lock based on client_id hash to prevent concurrent ledger writes
      const lockKey = Math.abs(Buffer.from(input.clientId).reduce((a, b) => a + b, 0));
      await client.query('SELECT pg_advisory_xact_lock($1)', [lockKey]);

      // Get current balance snapshot
      const balanceResult = await client.query(`
        SELECT
          COALESCE(SUM(CASE WHEN type IN ('CREDIT_AVAILABLE', 'RELEASE_HOLD', 'REFUND', 'ADJUSTMENT')
            AND status = 'CONFIRMED' THEN amount ELSE 0 END), 0)
          -
          COALESCE(SUM(CASE WHEN type IN ('DEBIT_AVAILABLE', 'HOLD', 'FEE')
            AND status = 'CONFIRMED' THEN ABS(amount) ELSE 0 END), 0)
          AS available,
          COALESCE(SUM(CASE WHEN type = 'CREDIT_PENDING'
            AND status = 'CONFIRMED' THEN amount ELSE 0 END), 0)
          -
          COALESCE(SUM(CASE WHEN type = 'DEBIT_PENDING'
            AND status = 'CONFIRMED' THEN ABS(amount) ELSE 0 END), 0)
          AS pending
        FROM ledger_entries
        WHERE client_id = $1 AND status != 'REVERSED'
      `, [input.clientId]);

      const currentAvailable = parseInt(balanceResult.rows[0].available) || 0;
      const currentPending = parseInt(balanceResult.rows[0].pending) || 0;

      // Calculate new balance after this entry
      let newAvailable = currentAvailable;
      let newPending = currentPending;

      const entryType = input.type || 'ADJUSTMENT';
      if (['CREDIT_AVAILABLE', 'RELEASE_HOLD', 'REFUND'].includes(entryType)) {
        newAvailable += Math.abs(input.amount);
      } else if (['DEBIT_AVAILABLE', 'HOLD', 'FEE'].includes(entryType)) {
        newAvailable -= Math.abs(input.amount);
      } else if (entryType === 'CREDIT_PENDING') {
        newPending += Math.abs(input.amount);
      } else if (entryType === 'DEBIT_PENDING') {
        newPending -= Math.abs(input.amount);
      } else if (entryType === 'ADJUSTMENT') {
        if (input.amount > 0) newAvailable += input.amount;
        else newAvailable += input.amount; // negative
      }

      const result = await client.query(`
        INSERT INTO ledger_entries (
          client_id, type, status, amount,
          balance_available, balance_pending,
          reference_type, reference_id,
          description, metadata, reversed_entry_id
        ) VALUES ($1, $2, 'CONFIRMED', $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *
      `, [
        input.clientId,
        input.type,
        input.amount,
        newAvailable,
        newPending,
        input.referenceType || null,
        input.referenceId || null,
        input.description || null,
        JSON.stringify(input.metadata || {}),
        (input as { reversedEntryId?: string }).reversedEntryId || null,
      ]);

      await client.query('COMMIT');

      const entry = this.mapRow(result.rows[0]);
      logger.info({
        entryId: entry.id,
        clientId: entry.clientId,
        type: entry.type,
        amount: entry.amount,
        balanceAvailable: newAvailable,
        balancePending: newPending,
      }, `Ledger entry created: ${entry.type}`);

      return entry;
    } catch (error) {
      await client.query('ROLLBACK');
      logger.error({ error, input }, 'Failed to create ledger entry');
      throw error;
    } finally {
      client.release();
    }
  }

  private mapRow(row: Record<string, unknown>): LedgerEntry {
    return {
      id: row.id as string,
      clientId: row.client_id as string,
      type: row.type as string,
      status: row.status as string,
      amount: parseInt(row.amount as string),
      balanceAvailable: parseInt(row.balance_available as string),
      balancePending: parseInt(row.balance_pending as string),
      referenceType: row.reference_type as string | undefined,
      referenceId: row.reference_id as string | undefined,
      description: row.description as string | undefined,
      createdAt: (row.created_at as Date)?.toISOString?.() || row.created_at as string,
    };
  }
}

export const ledgerService = new LedgerService();
