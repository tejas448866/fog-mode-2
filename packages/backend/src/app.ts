import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express, { Express, NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import {
  ConnectionRiskEngine,
  DemoRouteDataProvider,
  DemoTrainDataProvider,
  LiveRailApiProvider,
  NotificationDispatcher,
  SmartRouteFinder,
  TrainDataProvider,
  TravelAssistantService,
} from '@fogmode/core';
import {
  DynamoDbRepository,
  FogModeRepository,
  LocalFileRepository,
  ensureDatabaseSeeded,
} from '@fogmode/db';
import { AppConfig, loadConfig } from './config/env.js';
import { openApiSpec } from './docs/openapi.js';
import { createAuthMiddleware } from './middleware/auth.js';
import { createAssistantRouter } from './routes/assistant.routes.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { createDemoRouter } from './routes/demo.routes.js';
import { createEventsRouter } from './routes/events.routes.js';
import { createJourneysRouter } from './routes/journeys.routes.js';
import { createNotificationsRouter } from './routes/notifications.routes.js';
import { createProfileRouter } from './routes/profile.routes.js';
import { createStationsRouter } from './routes/stations.routes.js';
import { createTrainsRouter } from './routes/trains.routes.js';
import {
  FogModeServices,
  MonitoringOrchestrator,
} from './services/monitoringOrchestrator.js';
import { logStructured } from './utils/logger.js';

export interface BuiltBackend {
  app: Express;
  config: AppConfig;
  services: FogModeServices;
  orchestrator: MonitoringOrchestrator;
}

export async function createFogModeApp(overrides?: {
  config?: Partial<AppConfig>;
  repo?: FogModeRepository;
}): Promise<BuiltBackend> {
  const config: AppConfig = { ...loadConfig(), ...(overrides?.config ?? {}) };

  const repo: FogModeRepository =
    overrides?.repo ??
    (config.dataStore === 'dynamodb'
      ? new DynamoDbRepository(config.dynamoTableName, config.awsRegion)
      : new LocalFileRepository(config.localDbPath));

  await ensureDatabaseSeeded(repo);

  const demoTrainProvider = new DemoTrainDataProvider();
  const savedDemoState = await repo.getDemoState();
  if (savedDemoState) {
    demoTrainProvider.setSimulationState(savedDemoState);
  }

  const trainProvider: TrainDataProvider =
    config.trainDataProvider === 'live-adapter' && config.railApiBaseUrl && config.railApiKey
      ? new LiveRailApiProvider(config.railApiBaseUrl, config.railApiKey, demoTrainProvider)
      : demoTrainProvider;

  const routeProvider = new DemoRouteDataProvider();
  const routeFinder = new SmartRouteFinder(routeProvider);
  const riskEngine = new ConnectionRiskEngine();
  const notificationDispatcher = new NotificationDispatcher({
    awsRegion: config.awsRegion,
    snsTopicArn: config.snsAlertTopicArn,
  });
  const assistantService = new TravelAssistantService({
    awsRegion: config.awsRegion,
    bedrockModelId: config.bedrockModelId,
    providerMode: config.aiAssistantProvider,
  });

  const services: FogModeServices = {
    repo,
    trainProvider,
    demoTrainProvider,
    routeProvider,
    routeFinder,
    riskEngine,
    notificationDispatcher,
    assistantService,
    staleThresholdMinutes: config.staleDataThresholdMinutes,
  };

  const orchestrator = new MonitoringOrchestrator(services);

  const app = express();
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(
    cors({
      origin: config.frontendUrl === '*' ? true : [config.frontendUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  // OpenAPI JSON & Interactive Swagger Documentation
  app.get('/api/openapi.json', (_req, res) => {
    res.json(openApiSpec);
  });
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'fog-mode-2',
      stage: config.appStage,
      dataStore: config.dataStore,
      trainProvider: trainProvider.providerName,
      isDemoMode: trainProvider.isDemoMode,
      timestamp: new Date().toISOString(),
    });
  });

  // Public auth routes
  app.use('/api/auth', createAuthRouter(repo, config.jwtSecret));

  // Protected routes
  const requireAuth = createAuthMiddleware(config.jwtSecret);
  app.use('/api/profile', requireAuth, createProfileRouter(repo));
  app.use('/api/journeys', requireAuth, createJourneysRouter(services, orchestrator));
  app.use('/api/stations', requireAuth, createStationsRouter(repo));
  app.use('/api/trains', requireAuth, createTrainsRouter(services));
  app.use('/api/notifications', requireAuth, createNotificationsRouter(services));
  app.use('/api/assistant', requireAuth, createAssistantRouter(services, orchestrator));
  app.use('/api/demo', requireAuth, createDemoRouter(services, orchestrator));
  app.use('/api/events', requireAuth, createEventsRouter());

  // Serve built React frontend in single-origin production deployments
  if (process.env.SERVE_FRONTEND !== 'false') {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const frontendDistDir = path.resolve(__dirname, '../../frontend/dist');
    const indexHtml = path.join(frontendDistDir, 'index.html');
    if (fs.existsSync(indexHtml)) {
      app.use(express.static(frontendDistDir));
      app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api')) {
          next();
          return;
        }
        res.sendFile(indexHtml);
      });
    }
  }

  // Global error handler
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    logStructured('ERROR', 'Unhandled API error', { error: err.message, stack: err.stack });
    res.status(500).json({ error: 'Internal server error', message: err.message });
  });

  return { app, config, services, orchestrator };
}
