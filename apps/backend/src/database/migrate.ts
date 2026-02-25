import fs from 'fs';
import path from 'path';
import { getPool, logger } from '../config';

export async function runMigrations(): Promise<void> {
  const pool = getPool();
  const migrationsDir = path.resolve(__dirname, 'migrations');

  try {
    // Ensure schema_migrations table exists
    await pool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id SERIAL PRIMARY KEY,
        migration_name VARCHAR(255) NOT NULL UNIQUE,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // Get already applied migrations
    const applied = await pool.query('SELECT migration_name FROM schema_migrations ORDER BY id');
    const appliedSet = new Set(applied.rows.map((r: { migration_name: string }) => r.migration_name));

    // Read migration files
    const files = fs.readdirSync(migrationsDir)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    for (const file of files) {
      const migrationName = file.replace('.sql', '');

      if (appliedSet.has(migrationName)) {
        logger.debug({ migration: migrationName }, 'Migration already applied, skipping');
        continue;
      }

      logger.info({ migration: migrationName }, 'Applying migration...');

      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query(sql);
        await client.query(
          'INSERT INTO schema_migrations (migration_name) VALUES ($1) ON CONFLICT (migration_name) DO NOTHING',
          [migrationName]
        );
        await client.query('COMMIT');
        logger.info({ migration: migrationName }, 'Migration applied successfully');
      } catch (error) {
        await client.query('ROLLBACK');
        logger.error({ migration: migrationName, error }, 'Migration failed, rolled back');
        throw error;
      } finally {
        client.release();
      }
    }

    logger.info('All migrations applied');
  } catch (error) {
    logger.error({ error }, 'Migration runner failed');
    throw error;
  }
}
