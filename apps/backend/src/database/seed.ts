import bcrypt from 'bcryptjs';
import { getPool, env, logger } from '../config';

export async function seedAdminUser(): Promise<void> {
  const pool = getPool();

  try {
    // Check if admin_users table exists
    const tableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'admin_users'
      );
    `);

    if (!tableCheck.rows[0].exists) {
      logger.info('admin_users table does not exist yet, skipping seed');
      return;
    }

    // Check if admin already exists
    const existing = await pool.query(
      'SELECT id FROM admin_users WHERE email = $1',
      [env.adminEmail]
    );

    if (existing.rows.length > 0) {
      logger.info('Admin user already exists, skipping seed');
    } else {
      // Create admin user
      const passwordHash = await bcrypt.hash(env.adminPassword, 12);

      await pool.query(
        `INSERT INTO admin_users (id, email, password_hash, name, role, is_active, created_at, updated_at)
         VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, NOW(), NOW())`,
        [env.adminEmail, passwordHash, 'Administrador', 'admin', true]
      );

      logger.info({ email: env.adminEmail }, 'Admin user seeded successfully');
    }

    // ─── Seed Demo Client ──────────────────────────────────────────────────
    await seedDemoClient(pool);

  } catch (error) {
    logger.error({ error }, 'Failed to seed');
  }
}

async function seedDemoClient(pool: any): Promise<void> {
  try {
    // Check if clients table exists
    const tableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'clients'
      );
    `);

    if (!tableCheck.rows[0].exists) {
      logger.info('clients table does not exist yet, skipping demo client seed');
      return;
    }

    const demoEmail = 'demo@vortexpay.com';

    // Check if demo client already exists
    const existing = await pool.query(
      'SELECT id FROM clients WHERE email = $1',
      [demoEmail]
    );

    if (existing.rows.length > 0) {
      logger.info('Demo client already exists, skipping seed');
      return;
    }

    // Create demo client (using actual table columns: name, email, cnpj, type, status, kyc_status, level)
    const clientResult = await pool.query(
      `INSERT INTO clients (id, name, company_name, email, cnpj, type, level, status, kyc_status, created_at, updated_at)
       VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
       RETURNING id`,
      ['Empresa Demo', 'Empresa Demo LTDA', demoEmail, '12345678000190', 'PJ', 'N3', 'ACTIVE', 'APPROVED']
    );

    const clientId = clientResult.rows[0].id;

    // Check if client_api_keys table exists
    const apiKeysTableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'client_api_keys'
      );
    `);

    if (apiKeysTableCheck.rows[0].exists) {
      // Create a demo API key (the login accepts 'demo-key' for any active client,
      // but we also create a real key for the API Keys page)
      await pool.query(
        `INSERT INTO client_api_keys (id, client_id, name, key_hash, revoked, created_at)
         VALUES (gen_random_uuid(), $1, $2, $3, false, NOW())`,
        [clientId, 'Chave de Demonstração', 'demo-key']
      );

      logger.info({ email: demoEmail }, 'Demo API key created');
    }

    // Create initial ledger entry (zero balance)
    const ledgerTableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'ledger_entries'
      );
    `);

    if (ledgerTableCheck.rows[0].exists) {
      await pool.query(
        `INSERT INTO ledger_entries (id, client_id, type, amount, balance_after, description, reference_type, reference_id, created_at)
         VALUES (gen_random_uuid(), $1, 'CREDIT', 50000, 50000, 'Saldo inicial de demonstração', 'SEED', gen_random_uuid(), NOW())`,
        [clientId]
      );

      logger.info('Demo client initial balance seeded (R$ 500,00)');
    }

    logger.info({ email: demoEmail }, 'Demo client seeded successfully');
  } catch (error) {
    logger.error({ error }, 'Failed to seed demo client');
  }
}
