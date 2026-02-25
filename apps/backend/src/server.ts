import { app } from './app';
import { env, logger, testDatabaseConnection, closeDatabasePool } from './config';
import { runMigrations, seedAdminUser } from './database';

async function bootstrap(): Promise<void> {
  logger.info('═══════════════════════════════════════════════════════');
  logger.info('  Pix Platform Backend - Starting...');
  logger.info('═══════════════════════════════════════════════════════');
  logger.info({ env: env.nodeEnv, port: env.port }, 'Configuration loaded');

  // Test database connection
  const dbConnected = await testDatabaseConnection();
  if (!dbConnected) {
    logger.warn('Database is not available. Server will start without DB features.');
  } else {
    // Run migrations
    try {
      await runMigrations();
      logger.info('Migrations completed');
    } catch (error) {
      logger.error({ error }, 'Migration failed');
    }

    // Seed admin user
    try {
      await seedAdminUser();
    } catch (error) {
      logger.error({ error }, 'Admin seed failed');
    }
  }

  // Start HTTP server
  const server = app.listen(env.port, '0.0.0.0', () => {
    logger.info(`Server running on http://0.0.0.0:${env.port}`);
    logger.info(`Health check: http://localhost:${env.port}/health`);
    logger.info(`API base: http://localhost:${env.port}${env.apiPrefix}`);
    logger.info('═══════════════════════════════════════════════════════');
  });

  // Graceful shutdown
  const gracefulShutdown = async (signal: string) => {
    logger.info({ signal }, 'Received shutdown signal');

    server.close(async () => {
      logger.info('HTTP server closed');
      await closeDatabasePool();
      logger.info('All connections closed. Exiting.');
      process.exit(0);
    });

    // Force shutdown after 30 seconds
    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 30000);
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  process.on('unhandledRejection', (reason) => {
    logger.error({ reason }, 'Unhandled Promise Rejection');
  });

  process.on('uncaughtException', (error) => {
    logger.fatal({ error }, 'Uncaught Exception');
    process.exit(1);
  });
}

bootstrap().catch((error) => {
  logger.fatal({ error }, 'Failed to start server');
  process.exit(1);
});
