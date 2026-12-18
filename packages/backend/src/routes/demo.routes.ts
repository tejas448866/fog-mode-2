import { Router } from 'express';
import { demoStationMutationSchema, demoTrainMutationSchema } from '@fogmode/shared';
import { AuthenticatedRequest } from '../middleware/auth.js';
import {
  FogModeServices,
  MonitoringOrchestrator,
} from '../services/monitoringOrchestrator.js';

export function createDemoRouter(
  services: FogModeServices,
  orchestrator: MonitoringOrchestrator
): Router {
  const router = Router();

  router.get('/state', (_req, res) => {
    res.json({
      simulationState: services.demoTrainProvider.getSimulationState(),
      isDemoMode: services.trainProvider.isDemoMode,
    });
  });

  router.post('/train', async (req: AuthenticatedRequest, res) => {
    const parsed = demoTrainMutationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }

    const state = services.demoTrainProvider.mutateTrain(parsed.data.trainNumber, {
      delayMinutes: parsed.data.delayMinutes,
      cancelled: parsed.data.cancelled,
      estimatedArrivalOverride: parsed.data.estimatedArrivalOverride,
      apiUnavailable: parsed.data.apiUnavailable,
      staleMinutesAgo: parsed.data.staleMinutesAgo,
      statusMessage: parsed.data.statusMessage,
    });
    await services.repo.saveDemoState(state);

    const journeys = await orchestrator.evaluateUserJourneys(req.auth!.userId);
    res.json({ simulationState: state, journeys });
  });

  router.post('/station', async (req: AuthenticatedRequest, res) => {
    const parsed = demoStationMutationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }

    const state = services.demoTrainProvider.mutateStation(parsed.data.stationCode, {
      crowdLevel: parsed.data.crowdLevel,
      transferOverrideMinutes: parsed.data.transferOverrideMinutes,
    });
    await services.repo.saveDemoState(state);

    const journeys = await orchestrator.evaluateUserJourneys(req.auth!.userId);
    res.json({ simulationState: state, journeys });
  });

  router.post('/outage', async (req: AuthenticatedRequest, res) => {
    const outage = Boolean((req.body as { outage?: boolean }).outage);
    const state = services.demoTrainProvider.setGlobalApiOutage(outage);
    await services.repo.saveDemoState(state);

    const journeys = await orchestrator.evaluateUserJourneys(req.auth!.userId);
    res.json({ simulationState: state, journeys });
  });

  router.post('/trigger-risk', async (req: AuthenticatedRequest, res) => {
    const { journeyId, severity = 'RED' } = req.body as {
      journeyId?: string;
      severity?: 'YELLOW' | 'ORANGE' | 'RED';
    };

    const journeys = await services.repo.listJourneysByUser(req.auth!.userId);
    const target = journeyId ? journeys.find((j) => j.journeyId === journeyId) : journeys[0];
    if (!target) {
      res.status(404).json({ error: 'No journey found to simulate risk' });
      return;
    }

    const delayMinutes = severity === 'RED' ? 32 : severity === 'ORANGE' ? 22 : 14;
    const state = services.demoTrainProvider.mutateTrain(target.legs[0].trainNumber, {
      delayMinutes,
      cancelled: false,
      apiUnavailable: false,
      staleMinutesAgo: 0,
      statusMessage: `DEMO: Simulated ${delayMinutes}m delay to trigger ${severity} connection risk.`,
    });
    await services.repo.saveDemoState(state);

    const updated = await orchestrator.evaluateUserJourneys(req.auth!.userId);
    res.json({ simulationState: state, journeys: updated });
  });

  router.post('/reset', async (req: AuthenticatedRequest, res) => {
    const state = services.demoTrainProvider.resetSimulation();
    await services.repo.saveDemoState(state);
    const journeys = await orchestrator.evaluateUserJourneys(req.auth!.userId);
    res.json({ simulationState: state, journeys });
  });

  return router;
}
