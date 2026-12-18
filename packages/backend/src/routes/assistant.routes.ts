import { Router } from 'express';
import { DEFAULT_USER_PREFERENCES, assistantMessageSchema } from '@fogmode/shared';
import { AuthenticatedRequest } from '../middleware/auth.js';
import {
  FogModeServices,
  MonitoringOrchestrator,
} from '../services/monitoringOrchestrator.js';

export function createAssistantRouter(
  services: FogModeServices,
  orchestrator: MonitoringOrchestrator
): Router {
  const router = Router();

  router.post('/chat', async (req: AuthenticatedRequest, res) => {
    const parsed = assistantMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }

    const user = await services.repo.getUserById(req.auth!.userId);
    const location = await services.repo.getLocationContext(req.auth!.userId);

    let snapshot = undefined;
    if (parsed.data.journeyId) {
      snapshot =
        (await orchestrator.evaluateAndPersistJourney(req.auth!.userId, parsed.data.journeyId)) ??
        undefined;
    } else {
      const journeys = await services.repo.listJourneysByUser(req.auth!.userId);
      if (journeys[0]) {
        snapshot =
          (await orchestrator.evaluateAndPersistJourney(
            req.auth!.userId,
            journeys[0].journeyId
          )) ?? undefined;
      }
    }

    const reply = await services.assistantService.respond({
      question: parsed.data.message,
      snapshot,
      preferences: user?.preferences ?? DEFAULT_USER_PREFERENCES,
      location: location ?? undefined,
      history: parsed.data.history,
    });

    res.json({ reply });
  });

  return router;
}
