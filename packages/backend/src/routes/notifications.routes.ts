import { Router } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { FogModeServices } from '../services/monitoringOrchestrator.js';

export function createNotificationsRouter(services: FogModeServices): Router {
  const router = Router();

  router.get('/', async (req: AuthenticatedRequest, res) => {
    const notifications = await services.repo.listNotifications(req.auth!.userId, 100);
    const unreadCount = notifications.filter((n) => !n.read).length;
    res.json({ notifications, unreadCount });
  });

  router.patch('/:id/read', async (req: AuthenticatedRequest, res) => {
    const read = (req.body as { read?: boolean }).read ?? true;
    const ok = await services.repo.markNotificationRead(
      req.auth!.userId,
      String(req.params.id),
      read
    );
    if (!ok) {
      res.status(404).json({ error: 'Notification not found' });
      return;
    }
    res.json({ ok: true });
  });

  router.post('/read-all', async (req: AuthenticatedRequest, res) => {
    const updated = await services.repo.markAllNotificationsRead(req.auth!.userId);
    res.json({ updated });
  });

  router.get('/receipts', async (_req, res) => {
    res.json({ receipts: services.notificationDispatcher.getDeliveryLog() });
  });

  return router;
}
