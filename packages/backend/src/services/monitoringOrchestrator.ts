import {
  ConnectionRiskEngine,
  DemoRouteDataProvider,
  DemoTrainDataProvider,
  NotificationDispatcher,
  SmartRouteFinder,
  TrainDataProvider,
  TravelAssistantService,
  decideJourneyAlerts,
} from '@fogmode/core';
import { FogModeRepository } from '@fogmode/db';
import {
  AlternativeRouteOption,
  CrowdLevel,
  DEFAULT_USER_PREFERENCES,
  Journey,
  MonitoringSnapshot,
  StationInfo,
  TrainStatus,
} from '@fogmode/shared';
import { liveEventBus } from './eventBus.js';
import { logStructured } from '../utils/logger.js';

export interface FogModeServices {
  repo: FogModeRepository;
  trainProvider: TrainDataProvider;
  demoTrainProvider: DemoTrainDataProvider;
  routeProvider: DemoRouteDataProvider;
  routeFinder: SmartRouteFinder;
  riskEngine: ConnectionRiskEngine;
  notificationDispatcher: NotificationDispatcher;
  assistantService: TravelAssistantService;
  staleThresholdMinutes: number;
}

export class MonitoringOrchestrator {
  private timer: NodeJS.Timeout | null = null;

  constructor(private readonly services: FogModeServices) {}

  startBackgroundLoop(intervalMs: number): void {
    if (this.timer) return;
    this.timer = setInterval(() => {
      void this.runAllMonitoredEvaluations();
    }, intervalMs);
    this.timer.unref?.();
    logStructured('INFO', 'Monitoring background scheduler started', { intervalMs });
  }

  stopBackgroundLoop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async runAllMonitoredEvaluations(): Promise<void> {
    const journeys = await this.services.repo.listAllMonitoredJourneys();
    for (const j of journeys) {
      try {
        await this.evaluateAndPersistJourney(j.userId, j.journeyId);
      } catch (err) {
        logStructured('ERROR', 'Scheduled journey evaluation failed', {
          journeyId: j.journeyId,
          error: (err as Error).message,
        });
      }
    }
  }

  async evaluateUserJourneys(userId: string): Promise<MonitoringSnapshot[]> {
    const journeys = await this.services.repo.listJourneysByUser(userId);
    const snapshots: MonitoringSnapshot[] = [];
    for (const j of journeys) {
      const snap = await this.evaluateAndPersistJourney(userId, j.journeyId);
      if (snap) snapshots.push(snap);
    }
    return snapshots;
  }

  async evaluateAndPersistJourney(
    userId: string,
    journeyId: string,
    nowIso?: string
  ): Promise<MonitoringSnapshot | null> {
    const journey = await this.services.repo.getJourney(userId, journeyId);
    if (!journey) return null;

    const now = nowIso ?? new Date().toISOString();
    const user = await this.services.repo.getUserById(userId);
    const preferences = user?.preferences ?? DEFAULT_USER_PREFERENCES;
    const passengerLocation = await this.services.repo.getLocationContext(userId);

    const allStationsList = await this.services.repo.listStations();
    const stations: Record<string, StationInfo> = {};
    for (const s of allStationsList) {
      stations[s.stationCode.toUpperCase()] = s;
    }

    // Apply demo station overrides (crowd / transfer overrides)
    const demoState = this.services.demoTrainProvider.getSimulationState();
    const crowdOverrides: Record<string, CrowdLevel> = {};
    for (const [code, ov] of Object.entries(demoState.stationOverrides)) {
      if (ov.crowdLevel) crowdOverrides[code] = ov.crowdLevel;
      if (stations[code] && typeof ov.transferOverrideMinutes === 'number') {
        stations[code] = {
          ...stations[code],
          baseTransferMinutes: ov.transferOverrideMinutes,
        };
      }
    }

    // Fetch train statuses for every leg
    const trainStatuses: Record<string, TrainStatus> =
      await this.services.trainProvider.getBatchTrainStatuses(journey.legs, now);

    for (const st of Object.values(trainStatuses)) {
      await this.services.repo.saveTrainStatus(st);
    }

    const previousAssessments = await this.services.repo.getLatestRiskAssessments(journeyId);

    const { assessments, overallRiskLevel } = this.services.riskEngine.evaluateJourney({
      journey,
      trainStatuses,
      stations,
      preferences,
      crowdOverrides,
      passengerLocation: passengerLocation ?? undefined,
      previousAssessments,
      staleThresholdMinutes: this.services.staleThresholdMinutes,
      nowIso: now,
    });

    await this.services.repo.appendRiskAssessments(assessments);

    // Search alternative routes whenever any connection is YELLOW, ORANGE, or RED
    let alternativeRoutes: AlternativeRouteOption[] = [];
    const atRisk = assessments.find((a) => a.riskLevel !== 'GREEN');
    if (atRisk) {
      const fromLeg = journey.legs[atRisk.connectionIndex];
      const finalLeg = journey.legs[journey.legs.length - 1];
      const fromStatus = trainStatuses[fromLeg.trainNumber];
      const earliestDeparture =
        fromStatus?.runningState === 'CANCELLED'
          ? now
          : fromStatus?.estimatedArrival ?? fromLeg.scheduledArrival;

      const routeRes = await this.services.routeFinder.findRecoveryRoutes({
        journey,
        atRiskAssessment: atRisk,
        earliestAvailableDepartureIso: earliestDeparture,
        interchangeStationCode: atRisk.interchangeStationCode,
        finalDestinationCode: finalLeg.destinationStationCode,
        originalScheduledArrivalIso: finalLeg.scheduledArrival,
        stations,
        preferences,
      });
      alternativeRoutes = routeRes.routes;
    }
    await this.services.repo.saveAlternativeRoutes(journeyId, alternativeRoutes);

    // Update journey metadata
    const updatedJourney: Journey = {
      ...journey,
      overallRiskLevel,
      status:
        journey.status === 'RECOVERED' && overallRiskLevel === 'GREEN'
          ? 'RECOVERED'
          : overallRiskLevel === 'ORANGE' || overallRiskLevel === 'RED'
            ? 'AT_RISK'
            : journey.monitoringEnabled
              ? 'ACTIVE'
              : 'MONITORING_PAUSED',
      lastEvaluatedAt: now,
      updatedAt: now,
    };
    await this.services.repo.saveJourney(updatedJourney);

    // Run intelligent alert decision engine if monitoring is enabled
    if (updatedJourney.monitoringEnabled) {
      const existingAlerts = await this.services.repo.listNotifications(userId, 100);
      const decision = decideJourneyAlerts({
        userId,
        journey: updatedJourney,
        assessments,
        previousAssessments,
        trainStatuses,
        existingAlerts,
        preferences: preferences.notifications,
        hasAlternativeRoutes: alternativeRoutes.length > 0,
        nowIso: now,
      });

      if (decision.notificationsToEmit.length > 0) {
        await this.services.repo.saveNotifications(decision.notificationsToEmit);
        for (const notif of decision.notificationsToEmit) {
          await this.services.notificationDispatcher.dispatch(notif, user ?? undefined);
        }
        liveEventBus.emitToUser(userId, 'notifications', decision.notificationsToEmit);
      }
    }

    const snapshot: MonitoringSnapshot = {
      journey: updatedJourney,
      trainStatuses,
      riskAssessments: assessments,
      alternativeRoutes,
      stations,
      syncedAt: now,
    };

    liveEventBus.emitToUser(userId, 'journey_update', snapshot);
    return snapshot;
  }
}
