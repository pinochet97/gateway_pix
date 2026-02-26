import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getPool } from '../../config/database';
const pool = getPool();
import { env } from '../../config/env';
import { sendSuccess, sendError, sendCreated } from '../../shared/response';
import { LedgerService } from '../../core/ledger.service';

const ledger = new LedgerService();

// Client authentication via API key
export async function clientLogin(req: Request, res: Response, _next: NextFunction) {
  try {
    const { email, api_key } = req.body;
    if (!email || !api_key) return sendError(res, 400, 'MISSING_FIELDS', 'E-mail e API key são obrigatórios');

    // For MVP: authenticate by email + simple key check
    const result = await pool.query(
      'SELECT id, name, email, type, status, kyc_status, level FROM clients WHERE email = $1 AND status = $2',
      [email, 'ACTIVE']
    );

    if (result.rows.length === 0) return sendError(res, 401, 'INVALID_CREDENTIALS', 'Credenciais inválidas');

    const client = result.rows[0];

    // Check API key (for MVP, use a simple hash check or accept a demo key)
    const keyResult = await pool.query(
      'SELECT id FROM client_api_keys WHERE client_id = $1 AND key_hash = $2 AND revoked = false',
      [client.id, api_key]
    );

    // For demo purposes, also accept 'demo-key' for any active client
    if (keyResult.rows.length === 0 && api_key !== 'demo-key') {
      return sendError(res, 401, 'INVALID_API_KEY', 'Chave de API inválida');
    }

    const token = jwt.sign({ id: client.id, type: 'client' }, env.jwtSecret, { expiresIn: 86400 });

    sendSuccess(res, { token, client });
  } catch (err) {
    console.error('[clientLogin] Error:', err);
    sendError(res, 500, 'INTERNAL_ERROR', 'Erro interno');
  }
}

export async function clientMe(req: Request, res: Response, _next: NextFunction) {
  try {
    const clientId = (req as any).clientId;
    const result = await pool.query(
      'SELECT id, name, email, type, status, kyc_status, level FROM clients WHERE id = $1',
      [clientId]
    );
    if (result.rows.length === 0) return sendError(res, 404, 'NOT_FOUND', 'Cliente não encontrado');
    sendSuccess(res, result.rows[0]);
  } catch {
    sendError(res, 500, 'INTERNAL_ERROR', 'Erro interno');
  }
}

export async function clientDashboard(req: Request, res: Response, _next: NextFunction) {
  try {
    const clientId = (req as any).clientId;
    const balance = await ledger.getBalance(clientId);
    sendSuccess(res, { ...balance });
  } catch {
    sendError(res, 500, 'INTERNAL_ERROR', 'Erro interno');
  }
}

export async function clientBalance(req: Request, res: Response, _next: NextFunction) {
  try {
    const clientId = (req as any).clientId;
    const balance = await ledger.getBalance(clientId);
    sendSuccess(res, balance);
  } catch {
    sendError(res, 500, 'INTERNAL_ERROR', 'Erro interno');
  }
}

export async function clientStatement(req: Request, res: Response, _next: NextFunction) {
  try {
    const clientId = (req as any).clientId;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const statement = await ledger.getStatement(clientId, { page, perPage: limit });
    sendSuccess(res, statement);
  } catch {
    sendError(res, 500, 'INTERNAL_ERROR', 'Erro interno');
  }
}

export async function clientCharges(req: Request, res: Response, _next: NextFunction) {
  try {
    const clientId = (req as any).clientId;
    const limit = parseInt(req.query.limit as string) || 20;
    const result = await pool.query(
      'SELECT * FROM charges WHERE client_id = $1 ORDER BY created_at DESC LIMIT $2',
      [clientId, limit]
    );
    sendSuccess(res, result.rows);
  } catch {
    sendError(res, 500, 'INTERNAL_ERROR', 'Erro interno');
  }
}

export async function clientCreateCharge(req: Request, res: Response, _next: NextFunction) {
  try {
    const clientId = (req as any).clientId;
    const { amount, description, idempotency_key } = req.body;
    if (!amount || !description || !idempotency_key) {
      return sendError(res, 400, 'MISSING_FIELDS', 'Campos obrigatórios: amount, description, idempotency_key');
    }

    // Check idempotency
    const existing = await pool.query('SELECT * FROM charges WHERE idempotency_key = $1', [idempotency_key]);
    if (existing.rows.length > 0) return sendSuccess(res, existing.rows[0]);

    const result = await pool.query(
      `INSERT INTO charges (client_id, amount, description, idempotency_key, status, pix_key, qr_code, expires_at)
       VALUES ($1, $2, $3, $4, 'CREATED', $5, $6, NOW() + INTERVAL '30 minutes')
       RETURNING *`,
      [clientId, amount, description, idempotency_key, `mock-pix-${Date.now()}`, `qr-${Date.now()}`]
    );
    sendCreated(res, result.rows[0]);
  } catch (err: any) {
    sendError(res, 500, 'INTERNAL_ERROR', err.message || 'Erro interno');
  }
}

export async function clientPayouts(req: Request, res: Response, _next: NextFunction) {
  try {
    const clientId = (req as any).clientId;
    const limit = parseInt(req.query.limit as string) || 20;
    const result = await pool.query(
      'SELECT * FROM payouts WHERE client_id = $1 ORDER BY created_at DESC LIMIT $2',
      [clientId, limit]
    );
    sendSuccess(res, result.rows);
  } catch {
    sendError(res, 500, 'INTERNAL_ERROR', 'Erro interno');
  }
}

export async function clientCreatePayout(req: Request, res: Response, _next: NextFunction) {
  try {
    const clientId = (req as any).clientId;
    const { amount, pix_key, pix_key_type, description } = req.body;
    if (!amount || !pix_key || !pix_key_type) {
      return sendError(res, 400, 'MISSING_FIELDS', 'Campos obrigatórios: amount, pix_key, pix_key_type');
    }

    const result = await pool.query(
      `INSERT INTO payouts (client_id, amount, pix_key, pix_key_type, description, status)
       VALUES ($1, $2, $3, $4, $5, 'PENDING')
       RETURNING *`,
      [clientId, amount, pix_key, pix_key_type, description || '']
    );
    sendCreated(res, result.rows[0]);
  } catch (err: any) {
    sendError(res, 500, 'INTERNAL_ERROR', err.message || 'Erro interno');
  }
}

// API Keys management
export async function clientApiKeys(req: Request, res: Response, _next: NextFunction) {
  try {
    const clientId = (req as any).clientId;
    const result = await pool.query(
      `SELECT id, name, CONCAT(LEFT(key_hash, 8), '...') as key_preview, created_at
       FROM client_api_keys WHERE client_id = $1 AND revoked = false ORDER BY created_at DESC`,
      [clientId]
    );
    sendSuccess(res, result.rows);
  } catch {
    sendError(res, 500, 'INTERNAL_ERROR', 'Erro interno');
  }
}

export async function clientCreateApiKey(req: Request, res: Response, _next: NextFunction) {
  try {
    const clientId = (req as any).clientId;
    const { name } = req.body;
    if (!name) return sendError(res, 400, 'MISSING_FIELDS', 'Nome é obrigatório');

    const key = `pk_live_${Date.now()}_${Math.random().toString(36).slice(2, 14)}`;
    const result = await pool.query(
      `INSERT INTO client_api_keys (client_id, name, key_hash) VALUES ($1, $2, $3) RETURNING id, name, key_hash as key, created_at`,
      [clientId, name, key]
    );
    sendCreated(res, result.rows[0]);
  } catch (err: any) {
    sendError(res, 500, 'INTERNAL_ERROR', err.message || 'Erro interno');
  }
}

export async function clientRevokeApiKey(req: Request, res: Response, _next: NextFunction) {
  try {
    const clientId = (req as any).clientId;
    const { id } = req.params;
    await pool.query(
      'UPDATE client_api_keys SET revoked = true WHERE id = $1 AND client_id = $2',
      [id, clientId]
    );
    sendSuccess(res, { message: 'Chave revogada' });
  } catch {
    sendError(res, 500, 'INTERNAL_ERROR', 'Erro interno');
  }
}

// Webhooks management
export async function clientWebhooks(req: Request, res: Response, _next: NextFunction) {
  try {
    const clientId = (req as any).clientId;
    const result = await pool.query(
      'SELECT * FROM client_webhooks WHERE client_id = $1 AND active = true ORDER BY created_at DESC',
      [clientId]
    );
    sendSuccess(res, result.rows);
  } catch {
    sendError(res, 500, 'INTERNAL_ERROR', 'Erro interno');
  }
}

export async function clientCreateWebhook(req: Request, res: Response, _next: NextFunction) {
  try {
    const clientId = (req as any).clientId;
    const { url, events } = req.body;
    if (!url || !events || !Array.isArray(events)) {
      return sendError(res, 400, 'MISSING_FIELDS', 'URL e events são obrigatórios');
    }

    const result = await pool.query(
      `INSERT INTO client_webhooks (client_id, url, events) VALUES ($1, $2, $3) RETURNING *`,
      [clientId, url, JSON.stringify(events)]
    );
    sendCreated(res, result.rows[0]);
  } catch (err: any) {
    sendError(res, 500, 'INTERNAL_ERROR', err.message || 'Erro interno');
  }
}

export async function clientDeleteWebhook(req: Request, res: Response, _next: NextFunction) {
  try {
    const clientId = (req as any).clientId;
    const { id } = req.params;
    await pool.query(
      'UPDATE client_webhooks SET active = false WHERE id = $1 AND client_id = $2',
      [id, clientId]
    );
    sendSuccess(res, { message: 'Webhook removido' });
  } catch {
    sendError(res, 500, 'INTERNAL_ERROR', 'Erro interno');
  }
}
