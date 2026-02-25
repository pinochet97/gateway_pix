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
      return;
    }

    // Create admin user
    const passwordHash = await bcrypt.hash(env.adminPassword, 12);

    await pool.query(
      `INSERT INTO admin_users (id, email, password_hash, name, role, is_active, created_at, updated_at)
       VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, NOW(), NOW())`,
      [env.adminEmail, passwordHash, 'Administrador', 'admin', true]
    );

    logger.info({ email: env.adminEmail }, 'Admin user seeded successfully');
  } catch (error) {
    logger.error({ error }, 'Failed to seed admin user');
  }
}
