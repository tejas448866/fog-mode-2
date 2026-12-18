import { createFogModeApp } from './app.js';
import { logStructured } from './utils/logger.js';

async function main() {
  const { app, config, orchestrator } = await createFogModeApp();
  orchestrator.startBackgroundLoop(config.monitorIntervalMs);

  app.listen(config.port, () => {
    logStructured('INFO', 'FOG MODE 2.0 Backend API listening', {
      port: config.port,
      stage: config.appStage,
      docsUrl: `http://localhost:${config.port}/api/docs`,
      dataStore: config.dataStore,
      provider: config.trainDataProvider,
    });
  });
}

main().catch((err) => {
  logStructured('ERROR', 'Fatal backend startup failure', { error: (err as Error).message });
  process.exit(1);
});
