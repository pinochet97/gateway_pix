import { getPool, logger } from '../config';

export interface CreateAuditLogInput {
  actorType: 'admin' | 'system' | 'webhook' | 'job';
  actorId?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

export interface AuditLogEntry {
  id: string;
  actorType: string;
  actorId?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  details: Record<string, unknown>;
  ipAddress?: string;
  createdAt: string;
}

export class AuditService {
  async log(input: CreateAuditLogInput): Promise<AuditLogEntry> {
    const pool = getPool();

    try {
      const result = await pool.query(`
        INSERT INTO audit_log (actor_type, actor_id, action, resource_type, resource_id, details, ip_address, user_agent)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *
      `, [
        input.actorType,
        input.actorId || null,
        input.action,
        input.resourceType,
        input.resourceId || null,
        JSON.stringify(input.details || {}),
        input.ipAddress || null,
        input.userAgent || null,
      ]);

      const row = result.rows[0];
      logger.debug({ action: input.action, resourceType: input.resourceType, resourceId: input.resourceId }, 'Audit log created');

      return this.mapRow(row);
    } catch (error) {
      logger.error({ error, input }, 'Failed to create audit log');
      throw error;
    }
  }

  async getByResource(resourceType: string, resourceId: string): Promise<AuditLogEntry[]> {
    const pool = getPool();
    const result = await pool.query(
      'SELECT * FROM audit_log WHERE resource_type = $1 AND resource_id = $2 ORDER BY created_at DESC',
      [resourceType, resourceId]
    );
    return result.rows.map(this.mapRow);
  }

  async search(options: {
    page?: number;
    perPage?: number;
    actorType?: string;
    action?: string;
    resourceType?: string;
    startDate?: string;
    endDate?: string;
  } = {}): Promise<{ entries: AuditLogEntry[]; total: number }> {
    const pool = getPool();
    const page = options.page || 1;
    const perPage = options.perPage || 50;
    const offset = (page - 1) * perPage;

    let whereClause = 'WHERE 1=1';
    const params: (string | number)[] = [];
    let paramIndex = 1;

    if (options.actorType) {
      whereClause += ` AND actor_type = $${paramIndex}`;
      params.push(options.actorType);
      paramIndex++;
    }
    if (options.action) {
      whereClause += ` AND action LIKE $${paramIndex}`;
      params.push(`%${options.action}%`);
      paramIndex++;
    }
    if (options.resourceType) {
      whereClause += ` AND resource_type = $${paramIndex}`;
      params.push(options.resourceType);
      paramIndex++;
    }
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

    const countResult = await pool.query(`SELECT COUNT(*) as total FROM audit_log ${whereClause}`, params);
    const result = await pool.query(
      `SELECT * FROM audit_log ${whereClause} ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, perPage, offset]
    );

    return {
      entries: result.rows.map(this.mapRow),
      total: parseInt(countResult.rows[0].total),
    };
  }

  private mapRow(row: Record<string, unknown>): AuditLogEntry {
    return {
      id: row.id as string,
      actorType: row.actor_type as string,
      actorId: row.actor_id as string | undefined,
      action: row.action as string,
      resourceType: row.resource_type as string,
      resourceId: row.resource_id as string | undefined,
      details: (row.details || {}) as Record<string, unknown>,
      ipAddress: row.ip_address as string | undefined,
      createdAt: (row.created_at as Date)?.toISOString?.() || row.created_at as string,
    };
  }
}

export const auditService = new AuditService();
