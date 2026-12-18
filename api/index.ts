import type { IncomingMessage, ServerResponse } from 'node:http';
import { createFogModeApp } from '@fogmode/backend';

let appPromise: ReturnType<typeof createFogModeApp> | null = null;

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (!appPromise) {
    appPromise = createFogModeApp({
      config: {
        frontendUrl: '*',
      },
    });
  }
  const { app } = await appPromise;
  return app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
}
