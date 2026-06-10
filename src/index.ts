import { env } from './config/env';
import { logger } from './lib/logger';
import { registry } from './registry/registry.service';
import { appData } from './db/appData.service';
import { initAdapters, shutdownAdapters } from './adapters/chains';
import app from './app';

async function bootstrap() {
  registry.init();
  appData.init();
  await initAdapters();

  const server = app.listen(env.PORT, () => {
    logger.info(
      { port: env.PORT, env: env.NODE_ENV, simulation: env.SIMULATION_MODE },
      '🚀 VaultChain Core started'
    );
    logger.info(`   Swagger:  http://localhost:${env.PORT}/docs`);
    logger.info(`   Health:   http://localhost:${env.PORT}/health`);
    logger.info(`   OpenAPI:  http://localhost:${env.PORT}/openapi.json`);
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Shutting down...');
    await shutdownAdapters();
    server.close(() => {
      logger.info('Server closed');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT',  () => shutdown('SIGINT'));
}

bootstrap().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
