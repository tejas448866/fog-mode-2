import type { IncomingMessage, ServerResponse } from 'node:http';

type BuiltApp = { app: (req: IncomingMessage, res: ServerResponse) => unknown };
let appPromise: Promise<BuiltApp> | null = null;

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (!appPromise) {
    appPromise = (async () => {
      const mod = await import('@fogmode/backend');
      return (await mod.createFogModeApp({
        config: {
          frontendUrl: '*',
        },
      })) as unknown as BuiltApp;
    })();
  }
  const { app } = await appPromise;
  return app(req, res);
}
