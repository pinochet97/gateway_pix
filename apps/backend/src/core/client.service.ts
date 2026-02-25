import { getPool, logger } from '../config';
import { NotFoundError, ValidationError, ConflictError } from '../shared/errors';
import { auditService } from './audit.service';

export interface CreateClientPFInput {
  name: string;
  cpf: string;
  birthDate: string;
  email: string;
  phone?: string;
  address?: {
    street?: string;
    number?: string;
    complement?: string;
    neighborhood?: string;
    city?: string;
    state?: string;
    zip?: string;
  };
}

export interface CreateClientPJInput {
  companyName: string;
  cnpj: string;
  legalRepresentative: string;
  email: string;
  phone?: string;
  address?: {
    street?: string;
    number?: string;
    complement?: string;
    neighborhood?: string;
    city?: string;
    state?: string;
    zip?: string;
  };
}

export interface Client {
  id: string;
  type: string;
  level: string;
  status: string;
  name?: string;
  cpf?: string;
  birthDate?: string;
  companyName?: string;
  cnpj?: string;
  legalRepresentative?: string;
  email: string;
  phone?: string;
  kycStatus: string;
  kycReviewedAt?: string;
  kycRejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface KYCReviewInput {
  clientId: string;
  decision: 'APPROVED' | 'APPROVED_LIMITED' | 'REJECTED';
  reason?: string;
  notes?: string;
  reviewedBy: string;
}

export class ClientService {

  async createPF(input: CreateClientPFInput): Promise<Client> {
    const pool = getPool();

    // Check for duplicate CPF
    const existing = await pool.query('SELECT id FROM clients WHERE cpf = $1', [input.cpf]);
    if (existing.rows.length > 0) {
      throw new ConflictError('CPF already registered');
    }

    const result = await pool.query(`
      INSERT INTO clients (
        type, name, cpf, birth_date, email, phone,
        address_street, address_number, address_complement,
        address_neighborhood, address_city, address_state, address_zip,
        level, status, kyc_status
      ) VALUES (
        'PF', $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12,
        'N1', 'PENDING', 'PENDING'
      ) RETURNING *
    `, [
      input.name, input.cpf, input.birthDate, input.email, input.phone || null,
      input.address?.street || null, input.address?.number || null,
      input.address?.complement || null, input.address?.neighborhood || null,
      input.address?.city || null, input.address?.state || null, input.address?.zip || null,
    ]);

    const client = this.mapRow(result.rows[0]);

    // Create default limits for N1
    await this.createDefaultLimits(client.id, 'N1');

    logger.info({ clientId: client.id, type: 'PF' }, 'Client PF created');
    return client;
  }

  async createPJ(input: CreateClientPJInput): Promise<Client> {
    const pool = getPool();

    const existing = await pool.query('SELECT id FROM clients WHERE cnpj = $1', [input.cnpj]);
    if (existing.rows.length > 0) {
      throw new ConflictError('CNPJ already registered');
    }

    const result = await pool.query(`
      INSERT INTO clients (
        type, company_name, cnpj, legal_representative, email, phone,
        address_street, address_number, address_complement,
        address_neighborhood, address_city, address_state, address_zip,
        level, status, kyc_status
      ) VALUES (
        'PJ', $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12,
        'N1', 'PENDING', 'PENDING'
      ) RETURNING *
    `, [
      input.companyName, input.cnpj, input.legalRepresentative, input.email, input.phone || null,
      input.address?.street || null, input.address?.number || null,
      input.address?.complement || null, input.address?.neighborhood || null,
      input.address?.city || null, input.address?.state || null, input.address?.zip || null,
    ]);

    const client = this.mapRow(result.rows[0]);
    await this.createDefaultLimits(client.id, 'N1');

    logger.info({ clientId: client.id, type: 'PJ' }, 'Client PJ created');
    return client;
  }

  async getById(id: string): Promise<Client> {
    const pool = getPool();
    const result = await pool.query('SELECT * FROM clients WHERE id = $1', [id]);
    if (result.rows.length === 0) throw new NotFoundError('Client');
    return this.mapRow(result.rows[0]);
  }

  async list(options: {
    page?: number; perPage?: number; status?: string; kycStatus?: string; type?: string; search?: string;
  } = {}): Promise<{ clients: Client[]; total: number }> {
    const pool = getPool();
    const page = options.page || 1;
    const perPage = options.perPage || 20;
    const offset = (page - 1) * perPage;

    let where = 'WHERE 1=1';
    const params: (string | number)[] = [];
    let idx = 1;

    if (options.status) { where += ` AND status = $${idx}`; params.push(options.status); idx++; }
    if (options.kycStatus) { where += ` AND kyc_status = $${idx}`; params.push(options.kycStatus); idx++; }
    if (options.type) { where += ` AND type = $${idx}`; params.push(options.type); idx++; }
    if (options.search) {
      where += ` AND (name ILIKE $${idx} OR company_name ILIKE $${idx} OR cpf ILIKE $${idx} OR cnpj ILIKE $${idx} OR email ILIKE $${idx})`;
      params.push(`%${options.search}%`);
      idx++;
    }

    const countResult = await pool.query(`SELECT COUNT(*) as total FROM clients ${where}`, params);
    const result = await pool.query(
      `SELECT * FROM clients ${where} ORDER BY created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, perPage, offset]
    );

    return {
      clients: result.rows.map(this.mapRow),
      total: parseInt(countResult.rows[0].total),
    };
  }

  async reviewKYC(input: KYCReviewInput): Promise<Client> {
    const pool = getPool();
    const client = await this.getById(input.clientId);

    let newStatus: string = client.status;
    let newLevel: string = client.level;

    if (input.decision === 'APPROVED') {
      newStatus = 'ACTIVE';
      newLevel = 'N2';
    } else if (input.decision === 'APPROVED_LIMITED') {
      newStatus = 'ACTIVE';
      newLevel = 'N1';
    } else if (input.decision === 'REJECTED') {
      newStatus = 'BLOCKED';
    }

    const result = await pool.query(`
      UPDATE clients SET
        kyc_status = $1, kyc_reviewed_by = $2, kyc_reviewed_at = NOW(),
        kyc_rejection_reason = $3, kyc_notes = $4,
        status = $5, level = $6, updated_at = NOW()
      WHERE id = $7 RETURNING *
    `, [input.decision, input.reviewedBy, input.reason || null, input.notes || null, newStatus, newLevel, input.clientId]);

    // Update limits if level changed
    if (newLevel !== client.level) {
      await this.updateLimitsForLevel(input.clientId, newLevel);
    }

    await auditService.log({
      actorType: 'admin',
      actorId: input.reviewedBy,
      action: `kyc.${input.decision.toLowerCase()}`,
      resourceType: 'client',
      resourceId: input.clientId,
      details: { decision: input.decision, reason: input.reason, previousStatus: client.kycStatus },
    });

    logger.info({ clientId: input.clientId, decision: input.decision }, 'KYC reviewed');
    return this.mapRow(result.rows[0]);
  }

  async updateStatus(clientId: string, status: string, adminId: string, reason?: string): Promise<Client> {
    const pool = getPool();
    const result = await pool.query(
      'UPDATE clients SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [status, clientId]
    );
    if (result.rows.length === 0) throw new NotFoundError('Client');

    await auditService.log({
      actorType: 'admin',
      actorId: adminId,
      action: `client.status.${status.toLowerCase()}`,
      resourceType: 'client',
      resourceId: clientId,
      details: { newStatus: status, reason },
    });

    return this.mapRow(result.rows[0]);
  }

  private async createDefaultLimits(clientId: string, level: string): Promise<void> {
    const pool = getPool();
    const limits = this.getLimitsForLevel(level);
    await pool.query(`
      INSERT INTO client_limits (client_id, level, daily_charge_limit, daily_payout_limit, single_charge_limit, single_payout_limit)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (client_id) DO UPDATE SET
        level = $2, daily_charge_limit = $3, daily_payout_limit = $4,
        single_charge_limit = $5, single_payout_limit = $6, updated_at = NOW()
    `, [clientId, level, limits.dailyCharge, limits.dailyPayout, limits.singleCharge, limits.singlePayout]);
  }

  private async updateLimitsForLevel(clientId: string, level: string): Promise<void> {
    await this.createDefaultLimits(clientId, level);
  }

  private getLimitsForLevel(level: string) {
    switch (level) {
      case 'N1': return { dailyCharge: 500000, dailyPayout: 200000, singleCharge: 100000, singlePayout: 50000 };
      case 'N2': return { dailyCharge: 5000000, dailyPayout: 2000000, singleCharge: 1000000, singlePayout: 500000 };
      case 'N3': return { dailyCharge: 50000000, dailyPayout: 20000000, singleCharge: 10000000, singlePayout: 5000000 };
      default: return { dailyCharge: 500000, dailyPayout: 200000, singleCharge: 100000, singlePayout: 50000 };
    }
  }

  private mapRow(row: Record<string, unknown>): Client {
    return {
      id: row.id as string,
      type: row.type as string,
      level: row.level as string,
      status: row.status as string,
      name: row.name as string | undefined,
      cpf: row.cpf as string | undefined,
      birthDate: row.birth_date ? (row.birth_date as Date).toISOString().split('T')[0] : undefined,
      companyName: row.company_name as string | undefined,
      cnpj: row.cnpj as string | undefined,
      legalRepresentative: row.legal_representative as string | undefined,
      email: row.email as string,
      phone: row.phone as string | undefined,
      kycStatus: row.kyc_status as string,
      kycReviewedAt: row.kyc_reviewed_at ? (row.kyc_reviewed_at as Date).toISOString() : undefined,
      kycRejectionReason: row.kyc_rejection_reason as string | undefined,
      createdAt: (row.created_at as Date).toISOString(),
      updatedAt: (row.updated_at as Date).toISOString(),
    };
  }
}

export const clientService = new ClientService();
