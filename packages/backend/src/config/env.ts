import dotenv from 'dotenv';
import os from 'node:os';
import path from 'node:path';

dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });
dotenv.config();

export interface AppConfig {
  nodeEnv: string;
  appStage: 'dev' | 'demo' | 'prod';
  port: number;
  frontendUrl: string;
  jwtSecret: string;
  authProvider: 'local' | 'cognito';
  cognitoUserPoolId?: string;
  cognitoClientId?: string;
  dataStore: 'local' | 'dynamodb';
  localDbPath: string;
  dynamoTableName: string;
  trainDataProvider: 'demo' | 'live-adapter';
  railApiBaseUrl?: string;
  railApiKey?: string;
  monitorIntervalMs: number;
  staleDataThresholdMinutes: number;
  awsRegion: string;
  snsAlertTopicArn?: string;
  bedrockModelId?: string;
  aiAssistantProvider: 'auto' | 'bedrock' | 'fallback';
}

export function loadConfig(): AppConfig {
  const defaultDbPath = process.env.VERCEL
    ? path.join(os.tmpdir(), 'fogmode.db.json')
    : path.resolve(process.cwd(), '.data/fogmode.db.json');

  return {
    nodeEnv: process.env.NODE_ENV ?? 'development',
    appStage: (process.env.APP_STAGE as AppConfig['appStage']) ?? 'demo',
    port: Number(process.env.PORT ?? 4000),
    frontendUrl: process.env.FRONTEND_URL ?? (process.env.VERCEL ? '*' : 'http://localhost:5173'),
    jwtSecret: process.env.JWT_SECRET ?? 'fog-mode-2-dev-secret-change-in-production-2026',
    authProvider: (process.env.AUTH_PROVIDER as AppConfig['authProvider']) ?? 'local',
    cognitoUserPoolId: process.env.COGNITO_USER_POOL_ID || undefined,
    cognitoClientId: process.env.COGNITO_CLIENT_ID || undefined,
    dataStore: (process.env.DATA_STORE as AppConfig['dataStore']) ?? 'local',
    localDbPath: process.env.LOCAL_DB_PATH ?? defaultDbPath,
    dynamoTableName: process.env.DYNAMODB_TABLE_NAME ?? 'fogmode-main-demo',
    trainDataProvider: (process.env.TRAIN_DATA_PROVIDER as AppConfig['trainDataProvider']) ?? 'demo',
    railApiBaseUrl: process.env.RAIL_API_BASE_URL || undefined,
    railApiKey: process.env.RAIL_API_KEY || undefined,
    monitorIntervalMs: Number(process.env.MONITOR_INTERVAL_MS ?? 15000),
    staleDataThresholdMinutes: Number(process.env.STALE_DATA_THRESHOLD_MINUTES ?? 10),
    awsRegion: process.env.AWS_REGION ?? 'us-east-1',
    snsAlertTopicArn: process.env.SNS_ALERT_TOPIC_ARN || undefined,
    bedrockModelId: process.env.BEDROCK_MODEL_ID || undefined,
    aiAssistantProvider: (process.env.AI_ASSISTANT_PROVIDER as AppConfig['aiAssistantProvider']) ?? 'auto',
  };
}
