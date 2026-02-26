import { getPool, logger } from '../config';
import { auditService } from '../core/audit.service';

/**
 * Job: Motor de Regras de Antifraude
 * 
 * Executa um conjunto de regras para detectar comportamentos suspeitos
 * e gera alertas automáticos no painel de antifraude.
 * 
 * Regras implementadas:
 * 
 * 1. VELOCITY_CHARGES: >5 cobranças em 10 minutos para o mesmo cliente
 * 2. VELOCITY_PAYOUTS: >3 payouts em 30 minutos para o mesmo cliente
 * 3. HIGH_VALUE_NEW_CLIENT: Cobrança > R$ 500 para cliente N1 (novo)
 * 4. RAPID_CASHOUT: Payout solicitado < 30 min após recebimento de cobrança
 * 5. DAILY_VOLUME_SPIKE: Volume diário > 3x a média dos últimos 7 dias
 * 6. MULTIPLE_PAYOUT_KEYS: Payouts para > 3 chaves Pix diferentes no mesmo dia
 * 7. FAILED_CHARGES_SPIKE: > 5 cobranças falhadas/expiradas em 1 hora
 * 
 * Ações automáticas por severidade:
 * - LOW: Apenas gera alerta (monitoramento)
 * - MEDIUM: Gera alerta + reduz limites temporariamente
 * - HIGH: Gera alerta + bloqueia payouts do cliente
 * - CRITICAL: Gera alerta + suspende o cliente
 */

interface FraudRule {
  name: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  description: string;
  check: () => Promise<FraudAlert[]>;
}

interface FraudAlert {
  clientId: string;
  ruleName: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  description: string;
  details: Record<string, unknown>;
}

export async function antifraudJob(): Promise<void> {
  const pool = getPool();

  const rules: FraudRule[] = [
    {
      name: 'VELOCITY_CHARGES',
      severity: 'MEDIUM',
      description: 'Mais de 5 cobranças em 10 minutos',
      check: async () => {
        const result = await pool.query(`
          SELECT client_id, COUNT(*) as charge_count
          FROM charges
          WHERE created_at > NOW() - INTERVAL '10 minutes'
            AND status IN ('CREATED', 'PAID')
          GROUP BY client_id
          HAVING COUNT(*) > 5
        `);
        return result.rows.map(row => ({
          clientId: row.client_id,
          ruleName: 'VELOCITY_CHARGES',
          severity: 'MEDIUM' as const,
          description: `${row.charge_count} cobranças criadas nos últimos 10 minutos`,
          details: { chargeCount: parseInt(row.charge_count), windowMinutes: 10 },
        }));
      },
    },
    {
      name: 'VELOCITY_PAYOUTS',
      severity: 'HIGH',
      description: 'Mais de 3 payouts em 30 minutos',
      check: async () => {
        const result = await pool.query(`
          SELECT client_id, COUNT(*) as payout_count
          FROM payouts
          WHERE created_at > NOW() - INTERVAL '30 minutes'
            AND status IN ('REQUESTED', 'VALIDATED', 'PROCESSING', 'SUCCESS')
          GROUP BY client_id
          HAVING COUNT(*) > 3
        `);
        return result.rows.map(row => ({
          clientId: row.client_id,
          ruleName: 'VELOCITY_PAYOUTS',
          severity: 'HIGH' as const,
          description: `${row.payout_count} payouts solicitados nos últimos 30 minutos`,
          details: { payoutCount: parseInt(row.payout_count), windowMinutes: 30 },
        }));
      },
    },
    {
      name: 'HIGH_VALUE_NEW_CLIENT',
      severity: 'MEDIUM',
      description: 'Cobrança > R$ 500 para cliente N1 (novo)',
      check: async () => {
        const result = await pool.query(`
          SELECT ch.client_id, ch.amount, c.level, c.name, c.company_name
          FROM charges ch
          JOIN clients c ON c.id = ch.client_id
          WHERE ch.created_at > NOW() - INTERVAL '1 hour'
            AND ch.amount > 50000
            AND c.level = 'N1'
            AND ch.status IN ('CREATED', 'PAID')
        `);
        return result.rows.map(row => ({
          clientId: row.client_id,
          ruleName: 'HIGH_VALUE_NEW_CLIENT',
          severity: 'MEDIUM' as const,
          description: `Cobrança de R$ ${(parseInt(row.amount) / 100).toFixed(2)} para cliente N1 (${row.name || row.company_name})`,
          details: { amount: parseInt(row.amount), clientLevel: row.level },
        }));
      },
    },
    {
      name: 'RAPID_CASHOUT',
      severity: 'HIGH',
      description: 'Payout solicitado < 30 min após recebimento',
      check: async () => {
        const result = await pool.query(`
          SELECT DISTINCT p.client_id, p.id as payout_id, p.amount as payout_amount,
                 ch.id as charge_id, ch.paid_at,
                 EXTRACT(EPOCH FROM (p.created_at - ch.paid_at)) / 60 as minutes_between
          FROM payouts p
          JOIN charges ch ON ch.client_id = p.client_id
          WHERE p.created_at > NOW() - INTERVAL '1 hour'
            AND ch.status = 'PAID'
            AND ch.paid_at IS NOT NULL
            AND p.created_at - ch.paid_at < INTERVAL '30 minutes'
            AND p.created_at > ch.paid_at
        `);
        return result.rows.map(row => ({
          clientId: row.client_id,
          ruleName: 'RAPID_CASHOUT',
          severity: 'HIGH' as const,
          description: `Payout solicitado ${Math.round(parseFloat(row.minutes_between))} min após recebimento de cobrança`,
          details: {
            payoutId: row.payout_id,
            chargeId: row.charge_id,
            payoutAmount: parseInt(row.payout_amount),
            minutesBetween: Math.round(parseFloat(row.minutes_between)),
          },
        }));
      },
    },
    {
      name: 'DAILY_VOLUME_SPIKE',
      severity: 'MEDIUM',
      description: 'Volume diário > 3x a média dos últimos 7 dias',
      check: async () => {
        const result = await pool.query(`
          WITH daily_volumes AS (
            SELECT client_id, DATE(created_at) as day, SUM(amount) as daily_total
            FROM charges
            WHERE status = 'PAID'
              AND created_at > NOW() - INTERVAL '8 days'
            GROUP BY client_id, DATE(created_at)
          ),
          averages AS (
            SELECT client_id, AVG(daily_total) as avg_daily
            FROM daily_volumes
            WHERE day < CURRENT_DATE
            GROUP BY client_id
            HAVING COUNT(*) >= 3
          ),
          today AS (
            SELECT client_id, SUM(amount) as today_total
            FROM charges
            WHERE status = 'PAID'
              AND DATE(created_at) = CURRENT_DATE
            GROUP BY client_id
          )
          SELECT t.client_id, t.today_total, a.avg_daily,
                 ROUND(t.today_total::numeric / NULLIF(a.avg_daily, 0)::numeric, 1) as multiplier
          FROM today t
          JOIN averages a ON a.client_id = t.client_id
          WHERE t.today_total > a.avg_daily * 3
        `);
        return result.rows.map(row => ({
          clientId: row.client_id,
          ruleName: 'DAILY_VOLUME_SPIKE',
          severity: 'MEDIUM' as const,
          description: `Volume hoje R$ ${(parseInt(row.today_total) / 100).toFixed(2)} é ${row.multiplier}x a média diária`,
          details: {
            todayTotal: parseInt(row.today_total),
            avgDaily: Math.round(parseFloat(row.avg_daily)),
            multiplier: parseFloat(row.multiplier),
          },
        }));
      },
    },
    {
      name: 'MULTIPLE_PAYOUT_KEYS',
      severity: 'MEDIUM',
      description: 'Payouts para > 3 chaves Pix diferentes no mesmo dia',
      check: async () => {
        const result = await pool.query(`
          SELECT client_id, COUNT(DISTINCT pix_key) as unique_keys,
                 ARRAY_AGG(DISTINCT pix_key_type) as key_types
          FROM payouts
          WHERE DATE(created_at) = CURRENT_DATE
            AND status IN ('REQUESTED', 'VALIDATED', 'PROCESSING', 'SUCCESS')
          GROUP BY client_id
          HAVING COUNT(DISTINCT pix_key) > 3
        `);
        return result.rows.map(row => ({
          clientId: row.client_id,
          ruleName: 'MULTIPLE_PAYOUT_KEYS',
          severity: 'MEDIUM' as const,
          description: `Payouts para ${row.unique_keys} chaves Pix diferentes hoje`,
          details: { uniqueKeys: parseInt(row.unique_keys), keyTypes: row.key_types },
        }));
      },
    },
    {
      name: 'FAILED_CHARGES_SPIKE',
      severity: 'LOW',
      description: 'Mais de 5 cobranças falhadas/expiradas em 1 hora',
      check: async () => {
        const result = await pool.query(`
          SELECT client_id, COUNT(*) as failed_count,
                 SUM(CASE WHEN status = 'FAILED' THEN 1 ELSE 0 END) as failed,
                 SUM(CASE WHEN status = 'EXPIRED' THEN 1 ELSE 0 END) as expired
          FROM charges
          WHERE created_at > NOW() - INTERVAL '1 hour'
            AND status IN ('FAILED', 'EXPIRED')
          GROUP BY client_id
          HAVING COUNT(*) > 5
        `);
        return result.rows.map(row => ({
          clientId: row.client_id,
          ruleName: 'FAILED_CHARGES_SPIKE',
          severity: 'LOW' as const,
          description: `${row.failed_count} cobranças falhadas/expiradas na última hora (${row.failed} falhadas, ${row.expired} expiradas)`,
          details: {
            failedCount: parseInt(row.failed_count),
            failed: parseInt(row.failed),
            expired: parseInt(row.expired),
          },
        }));
      },
    },
  ];

  let totalAlerts = 0;
  let totalActions = 0;

  for (const rule of rules) {
    try {
      const alerts = await rule.check();

      for (const alert of alerts) {
        // Verificar se já existe um alerta OPEN para este cliente + regra nas últimas 2 horas
        const existing = await pool.query(`
          SELECT id FROM antifraud_alerts
          WHERE client_id = $1
            AND rule_name = $2
            AND status IN ('OPEN', 'REVIEWING')
            AND created_at > NOW() - INTERVAL '2 hours'
          LIMIT 1
        `, [alert.clientId, alert.ruleName]);

        if (existing.rows.length > 0) {
          continue; // Já existe alerta recente, não duplicar
        }

        // Criar o alerta
        const alertResult = await pool.query(`
          INSERT INTO antifraud_alerts (client_id, rule_name, severity, status, description, details)
          VALUES ($1, $2, $3, 'OPEN', $4, $5)
          RETURNING id
        `, [alert.clientId, alert.ruleName, alert.severity, alert.description, JSON.stringify(alert.details)]);

        totalAlerts++;

        // Executar ação automática baseada na severidade
        const actionTaken = await executeAutoAction(pool, alert);
        if (actionTaken) {
          await pool.query(`
            UPDATE antifraud_alerts SET action_taken = $1, action_details = $2, updated_at = NOW()
            WHERE id = $3
          `, [actionTaken.action, JSON.stringify(actionTaken.details), alertResult.rows[0].id]);
          totalActions++;
        }

        // Registrar no audit log
        await auditService.log({
          actorType: 'job',
          action: `antifraud.alert.${alert.severity.toLowerCase()}`,
          resourceType: 'client',
          resourceId: alert.clientId,
          details: {
            alertId: alertResult.rows[0].id,
            ruleName: alert.ruleName,
            severity: alert.severity,
            description: alert.description,
            actionTaken: actionTaken?.action || 'none',
            ...alert.details,
          },
        });
      }
    } catch (error) {
      logger.error({ rule: rule.name, error }, `Antifraud rule failed: ${rule.name}`);
    }
  }

  logger.info({
    rulesChecked: rules.length,
    alertsCreated: totalAlerts,
    actionsExecuted: totalActions,
  }, `Antifraud job completed: ${totalAlerts} alerts, ${totalActions} actions`);
}

/**
 * Executa ações automáticas baseadas na severidade do alerta.
 */
async function executeAutoAction(
  pool: ReturnType<typeof getPool>,
  alert: FraudAlert
): Promise<{ action: string; details: Record<string, unknown> } | null> {

  switch (alert.severity) {
    case 'CRITICAL': {
      // Suspender o cliente
      await pool.query(`
        UPDATE clients SET status = 'SUSPENDED', updated_at = NOW()
        WHERE id = $1 AND status != 'SUSPENDED'
      `, [alert.clientId]);

      logger.warn({
        clientId: alert.clientId,
        rule: alert.ruleName,
      }, 'CRITICAL: Client suspended by antifraud');

      return {
        action: 'client_suspended',
        details: { reason: `Antifraud: ${alert.ruleName}`, previousStatus: 'ACTIVE' },
      };
    }

    case 'HIGH': {
      // Bloquear payouts: reduzir limite de payout para 0 temporariamente
      await pool.query(`
        UPDATE client_limits SET
          single_payout_limit = 0,
          daily_payout_limit = 0,
          updated_at = NOW()
        WHERE client_id = $1
      `, [alert.clientId]);

      logger.warn({
        clientId: alert.clientId,
        rule: alert.ruleName,
      }, 'HIGH: Payouts blocked for client by antifraud');

      return {
        action: 'payouts_blocked',
        details: { reason: `Antifraud: ${alert.ruleName}`, limitsSetToZero: true },
      };
    }

    case 'MEDIUM': {
      // Reduzir limites pela metade
      await pool.query(`
        UPDATE client_limits SET
          single_charge_limit = GREATEST(single_charge_limit / 2, 10000),
          daily_charge_limit = GREATEST(daily_charge_limit / 2, 50000),
          single_payout_limit = GREATEST(single_payout_limit / 2, 5000),
          daily_payout_limit = GREATEST(daily_payout_limit / 2, 20000),
          updated_at = NOW()
        WHERE client_id = $1
      `, [alert.clientId]);

      logger.info({
        clientId: alert.clientId,
        rule: alert.ruleName,
      }, 'MEDIUM: Limits reduced for client by antifraud');

      return {
        action: 'limits_reduced',
        details: { reason: `Antifraud: ${alert.ruleName}`, reduction: '50%' },
      };
    }

    case 'LOW':
    default:
      // Apenas monitoramento, sem ação automática
      return null;
  }
}
