import { Router } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { liveEventBus } from '../services/eventBus.js';

export function createEventsRouter(): Router {
  const router = Router();

  router.get('/stream', (req: AuthenticatedRequest, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const clientId = liveEventBus.addClient(req.auth!.userId, res);
    res.write(`event: connected\ndata: ${JSON.stringify({ clientId, timestamp: new Date().toISOString() })}\n\n`);

    const keepAlive = setInterval(() => {
      res.write(`: ping\n\n`);
    }, 20000);

    req.on('close', () => {
      clearInterval(keepAlive);
      liveEventBus.removeClient(clientId);
    });
  });

  return router;
}
