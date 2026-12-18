import serverlessHttp from 'serverless-http';
import { createFogModeApp } from '@fogmode/backend';

let cachedHandler: ReturnType<typeof serverlessHttp> | null = null;

export const handler = async (
  event: Record<string, unknown>,
  context: Record<string, unknown>
) => {
  if (!cachedHandler) {
    const { app } = await createFogModeApp();
    cachedHandler = serverlessHttp(app);
  }
  return cachedHandler(event, context);
};
