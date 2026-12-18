import { Router } from 'express';
import crypto from 'node:crypto';
import {
  Journey,
  JourneyLeg,
  createJourneySchema,
  updateJourneySchema,
} from '@fogmode/shared';
import { AuthenticatedRequest } from '../middleware/auth.js';
import {
  FogModeServices,
  MonitoringOrchestrator,
} from '../services/monitoringOrchestrator.js';

export function createJourneysRouter(
  services: FogModeServices,
  orchestrator: MonitoringOrchestrator
): Router {
  const router = Router();

  router.get('/', async (req: AuthenticatedRequest, res) => {
    const snapshots = await orchestrator.evaluateUserJourneys(req.auth!.userId);
    res.json({ journeys: snapshots });
  });

  router.post('/', async (req: AuthenticatedRequest, res) => {
    const parsed = createJourneySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }

    const now = new Date().toISOString();
    const journeyId = `jrn_${crypto.randomUUID().slice(0, 10)}`;
    const legs: JourneyLeg[] = parsed.data.legs.map((l, idx) => ({
      ...l,
      legId: l.legId || `leg_${journeyId}_${idx}`,
      sequence: idx,
      connectingStationCode:
        idx < parsed.data.legs.length - 1
          ? l.connectingStationCode || l.destinationStationCode
          : undefined,
    }));

    const journey: Journey = {
      journeyId,
      userId: req.auth!.userId,
      title: parsed.data.title,
      status: parsed.data.monitoringEnabled === false ? 'MONITORING_PAUSED' : 'ACTIVE',
      monitoringEnabled: parsed.data.monitoringEnabled ?? true,
      legs,
      emergencyOverride: parsed.data.emergencyOverride,
      overallRiskLevel: 'GREEN',
      createdAt: now,
      updatedAt: now,
    };

    await services.repo.saveJourney(journey);

    if (journey.monitoringEnabled) {
      await services.repo.saveNotifications([
        {
          notificationId: `notif_${Date.now()}_start`,
          userId: req.auth!.userId,
          journeyId,
          category: 'MONITORING_STARTED',
          severity: 'INFO',
          title: `Monitoring Started: ${journey.title}`,
          message: `Fog Mode is tracking ${journey.legs.length} trains across ${journey.legs.length - 1} interchange(s).`,
          channelsAttempted: ['IN_APP'],
          channelsDelivered: ['IN_APP'],
          dedupeKey: `START_${journeyId}`,
          read: false,
          createdAt: now,
        },
      ]);
    }

    const snapshot = await orchestrator.evaluateAndPersistJourney(req.auth!.userId, journeyId);
    res.status(201).json({ snapshot });
  });

  router.get('/:id', async (req: AuthenticatedRequest, res) => {
    const snapshot = await orchestrator.evaluateAndPersistJourney(
      req.auth!.userId,
      String(req.params.id)
    );
    if (!snapshot) {
      res.status(404).json({ error: 'Journey not found' });
      return;
    }
    res.json({ snapshot });
  });

  router.put('/:id', async (req: AuthenticatedRequest, res) => {
    const existing = await services.repo.getJourney(req.auth!.userId, String(req.params.id));
    if (!existing) {
      res.status(404).json({ error: 'Journey not found' });
      return;
    }

    const parsed = updateJourneySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }

    const updatedLegs = parsed.data.legs
      ? parsed.data.legs.map((l, idx) => ({
          ...l,
          legId: l.legId || `leg_${existing.journeyId}_${idx}`,
          sequence: idx,
          connectingStationCode:
            idx < parsed.data.legs!.length - 1
              ? l.connectingStationCode || l.destinationStationCode
              : undefined,
        }))
      : existing.legs;

    const updated: Journey = {
      ...existing,
      title: parsed.data.title ?? existing.title,
      legs: updatedLegs,
      monitoringEnabled: parsed.data.monitoringEnabled ?? existing.monitoringEnabled,
      status: parsed.data.status ?? existing.status,
      emergencyOverride: parsed.data.emergencyOverride ?? existing.emergencyOverride,
      updatedAt: new Date().toISOString(),
    };

    await services.repo.saveJourney(updated);
    const snapshot = await orchestrator.evaluateAndPersistJourney(
      req.auth!.userId,
      existing.journeyId
    );
    res.json({ snapshot });
  });

  router.delete('/:id', async (req: AuthenticatedRequest, res) => {
    const deleted = await services.repo.deleteJourney(req.auth!.userId, String(req.params.id));
    if (!deleted) {
      res.status(404).json({ error: 'Journey not found' });
      return;
    }
    res.json({ ok: true });
  });

  router.post('/:id/monitoring', async (req: AuthenticatedRequest, res) => {
    const existing = await services.repo.getJourney(req.auth!.userId, String(req.params.id));
    if (!existing) {
      res.status(404).json({ error: 'Journey not found' });
      return;
    }
    const enabled = Boolean((req.body as { enabled?: boolean }).enabled);
    existing.monitoringEnabled = enabled;
    existing.status = enabled ? 'ACTIVE' : 'MONITORING_PAUSED';
    existing.updatedAt = new Date().toISOString();
    await services.repo.saveJourney(existing);

    const snapshot = await orchestrator.evaluateAndPersistJourney(
      req.auth!.userId,
      existing.journeyId
    );
    res.json({ snapshot });
  });

  router.post('/:id/evaluate', async (req: AuthenticatedRequest, res) => {
    const snapshot = await orchestrator.evaluateAndPersistJourney(
      req.auth!.userId,
      String(req.params.id)
    );
    if (!snapshot) {
      res.status(404).json({ error: 'Journey not found' });
      return;
    }
    res.json({ snapshot });
  });

  router.post('/:id/recover', async (req: AuthenticatedRequest, res) => {
    const journey = await services.repo.getJourney(req.auth!.userId, String(req.params.id));
    if (!journey) {
      res.status(404).json({ error: 'Journey not found' });
      return;
    }

    const { routeId } = req.body as { routeId?: string };
    const routes = await services.repo.getAlternativeRoutes(journey.journeyId);
    const chosen = routes.find((r) => r.routeId === routeId) ?? routes[0];
    if (!chosen) {
      res.status(404).json({ error: 'Alternative route not found' });
      return;
    }

    // Replace at-risk downstream legs from the first interchange onwards while keeping the inbound leg
    const firstLeg = journey.legs[0];
    const newLegs: JourneyLeg[] = [
      firstLeg,
      ...chosen.legs.map((altLeg, idx) => ({
        legId: `leg_rec_${Date.now()}_${idx}`,
        sequence: idx + 1,
        trainNumber: altLeg.trainNumber,
        trainName: altLeg.trainName,
        originStationCode: altLeg.originStationCode,
        originStationName: altLeg.originStationName,
        destinationStationCode: altLeg.destinationStationCode,
        destinationStationName: altLeg.destinationStationName,
        scheduledDeparture: altLeg.scheduledDeparture,
        scheduledArrival: altLeg.scheduledArrival,
        departurePlatform: altLeg.platform,
        arrivalPlatform: altLeg.platform,
        connectingStationCode:
          idx < chosen.legs.length - 1 ? altLeg.destinationStationCode : undefined,
      })),
    ];

    const recovered: Journey = {
      ...journey,
      legs: newLegs,
      status: 'RECOVERED',
      monitoringEnabled: true,
      updatedAt: new Date().toISOString(),
    };

    await services.repo.saveJourney(recovered);

    const now = new Date().toISOString();
    await services.repo.saveNotifications([
      {
        notificationId: `notif_${Date.now()}_recovered`,
        userId: req.auth!.userId,
        journeyId: journey.journeyId,
        category: 'JOURNEY_RECOVERED',
        severity: 'INFO',
        title: `Journey Recovered: ${journey.title}`,
        message: `Itinerary updated to ${chosen.legs
          .map((l) => `${l.trainNumber} (${l.originStationCode}→${l.destinationStationCode})`)
          .join(' + ')}. Fog Mode is monitoring the revised route.`,
        channelsAttempted: ['IN_APP', 'EMAIL'],
        channelsDelivered: ['IN_APP', 'EMAIL'],
        dedupeKey: `REC_${journey.journeyId}_${chosen.routeId}`,
        read: false,
        createdAt: now,
      },
    ]);

    const snapshot = await orchestrator.evaluateAndPersistJourney(
      req.auth!.userId,
      journey.journeyId
    );
    res.json({ snapshot, adoptedRoute: chosen });
  });

  router.get('/:id/risk-history', async (req: AuthenticatedRequest, res) => {
    const journey = await services.repo.getJourney(req.auth!.userId, String(req.params.id));
    if (!journey) {
      res.status(404).json({ error: 'Journey not found' });
      return;
    }
    const history = await services.repo.getRiskHistory(journey.journeyId, 50);
    res.json({ history });
  });

  router.get('/:id/routes', async (req: AuthenticatedRequest, res) => {
    const journey = await services.repo.getJourney(req.auth!.userId, String(req.params.id));
    if (!journey) {
      res.status(404).json({ error: 'Journey not found' });
      return;
    }
    const snapshot = await orchestrator.evaluateAndPersistJourney(
      req.auth!.userId,
      journey.journeyId
    );
    res.json({
      routes: snapshot?.alternativeRoutes ?? [],
      message:
        (snapshot?.alternativeRoutes.length ?? 0) > 0
          ? `Found ${snapshot!.alternativeRoutes.length} recovery option(s).`
          : 'No alternative routes needed or available for the current state.',
    });
  });

  return router;
}
