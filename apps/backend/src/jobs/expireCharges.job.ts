import { getPool, logger } from '../config';

/**
 * Job: Expiração de Cobranças
 * 
 * Marca como EXPIRED todas as cobranças com status CREATED
 * que já passaram da data de expiração.
 */
export async function expireChargesJob(): Promise<void> {
  const pool = getPool();

  try {
    const result = await pool.query(`
      UPDATE charges SET status = 'EXPIRED', updated_at = NOW()
      WHERE status = 'CREATED'
        AND expires_at < NOW()
      RETURNING id, client_id
    `);

    if (result.rows.length > 0) {
      logger.info({
        count: result.rows.length,
        chargeIds: result.rows.map(r => r.id),
      }, `Expire charges job: ${result.rows.length} charges expired`);
    } else {
      logger.debug('Expire charges job: no charges to expire');
    }
  } catch (error) {
    logger.error({ error }, 'Expire charges job failed');
    throw error;
  }
}
