import app from './app';
import { config } from './config';
import { initDB, initializeDatabase } from './config/database';
import logger from './config/logger';

async function start(): Promise<void> {
  await initDB();
  initializeDatabase();

  app.listen(config.port, () => {
    logger.info(`Noor Hotel API running on port ${config.port} [${config.nodeEnv}]`);
  });
}

start().catch((err) => {
  logger.error('Failed to start server:', err);
  process.exit(1);
});
