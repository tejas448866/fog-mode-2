import {
  DemoSimulationState,
  JourneyLeg,
  TrainStatus,
} from '@fogmode/shared';

export interface TrainDataProvider {
  readonly providerName: string;
  readonly isDemoMode: boolean;
  getTrainStatus(leg: JourneyLeg, nowIso?: string): Promise<TrainStatus>;
  getBatchTrainStatuses(legs: JourneyLeg[], nowIso?: string): Promise<Record<string, TrainStatus>>;
}

/**
 * Realistic DEMO train-data provider.
 * Clearly labels every response with `SIMULATED` (or `DELAYED`/`UNAVAILABLE` when injected)
 * and responds dynamically to the Demo Control Panel mutations.
 */
export class DemoTrainDataProvider implements TrainDataProvider {
  readonly providerName = 'demo-rail-simulator-v2';
  readonly isDemoMode = true;

  private simulationState: DemoSimulationState = {
    trainOverrides: {},
    stationOverrides: {},
    globalApiOutage: false,
    lastModifiedAt: new Date().toISOString(),
  };

  // Baseline demo schedules for realistic multi-leg behavior before judge mutations
  private readonly baselineDelays: Record<string, number> = {
    '12002': 4,   // Shatabdi / Intercity slight +4m baseline
    '12628': 0,   // Connecting express on time
    '22691': 0,
    'EST9114': 5, // Eurostar slight delay
    'ICE315': 0,
    'ICE523': 0,
    'AE2154': 0,
    'NE176': 3,
  };

  getSimulationState(): DemoSimulationState {
    return structuredClone(this.simulationState);
  }

  setSimulationState(state: DemoSimulationState): void {
    this.simulationState = structuredClone(state);
  }

  mutateTrain(
    trainNumber: string,
    patch: Partial<DemoSimulationState['trainOverrides'][string]>
  ): DemoSimulationState {
    const prev = this.simulationState.trainOverrides[trainNumber] ?? {};
    this.simulationState.trainOverrides[trainNumber] = {
      ...prev,
      ...patch,
    };
    this.simulationState.lastModifiedAt = new Date().toISOString();
    return this.getSimulationState();
  }

  mutateStation(
    stationCode: string,
    patch: Partial<DemoSimulationState['stationOverrides'][string]>
  ): DemoSimulationState {
    const prev = this.simulationState.stationOverrides[stationCode] ?? {};
    this.simulationState.stationOverrides[stationCode] = {
      ...prev,
      ...patch,
    };
    this.simulationState.lastModifiedAt = new Date().toISOString();
    return this.getSimulationState();
  }

  setGlobalApiOutage(outage: boolean): DemoSimulationState {
    this.simulationState.globalApiOutage = outage;
    this.simulationState.lastModifiedAt = new Date().toISOString();
    return this.getSimulationState();
  }

  resetSimulation(): DemoSimulationState {
    this.simulationState = {
      trainOverrides: {},
      stationOverrides: {},
      globalApiOutage: false,
      lastModifiedAt: new Date().toISOString(),
    };
    return this.getSimulationState();
  }

  async getTrainStatus(leg: JourneyLeg, nowIso?: string): Promise<TrainStatus> {
    const now = nowIso ? new Date(nowIso) : new Date();
    const fetchedAt = now.toISOString();
    const override = this.simulationState.trainOverrides[leg.trainNumber];

    if (this.simulationState.globalApiOutage || override?.apiUnavailable) {
      return {
        trainNumber: leg.trainNumber,
        trainName: leg.trainName,
        runningState: 'UNKNOWN',
        delayMinutes: 0,
        scheduledDeparture: leg.scheduledDeparture,
        estimatedDeparture: leg.scheduledDeparture,
        scheduledArrival: leg.scheduledArrival,
        estimatedArrival: leg.scheduledArrival,
        currentStationCode: leg.originStationCode,
        currentStationName: leg.originStationName,
        progressPercent: 0,
        platform: leg.arrivalPlatform || leg.departurePlatform,
        dataSource: 'UNAVAILABLE',
        lastUpdatedAt: new Date(now.getTime() - 45 * 60000).toISOString(),
        fetchedAt,
        uncertaintyMinutes: 15,
        statusMessage: 'Upstream rail telemetry unavailable (Demo Outage Mode). Showing scheduled timetable only.',
      };
    }

    const delayMinutes = override?.delayMinutes ?? this.baselineDelays[leg.trainNumber] ?? 0;
    const isCancelled = Boolean(override?.cancelled);
    const staleAgo = override?.staleMinutesAgo ?? 0;
    const lastUpdatedAt = new Date(now.getTime() - staleAgo * 60000).toISOString();

    const schedDepMs = new Date(leg.scheduledDeparture).getTime();
    const schedArrMs = new Date(leg.scheduledArrival).getTime();
    const estDep = new Date(schedDepMs + delayMinutes * 60000).toISOString();
    const estArr = override?.estimatedArrivalOverride
      ? override.estimatedArrivalOverride
      : new Date(schedArrMs + delayMinutes * 60000).toISOString();

    const totalTripMs = Math.max(1, schedArrMs - schedDepMs);
    const elapsedMs = now.getTime() - schedDepMs;
    const progressPercent = isCancelled
      ? 0
      : Math.max(5, Math.min(95, Math.round((elapsedMs / totalTripMs) * 100)));

    let dataSource: TrainStatus['dataSource'] = 'SIMULATED';
    if (staleAgo > 10) {
      dataSource = 'CACHED';
    } else if (delayMinutes > 0) {
      dataSource = 'DELAYED';
    }

    const runningState: TrainStatus['runningState'] = isCancelled
      ? 'CANCELLED'
      : delayMinutes > 0
        ? 'DELAYED'
        : 'ON_TIME';

    const statusMessage =
      override?.statusMessage ??
      (isCancelled
        ? `DEMO: Train ${leg.trainNumber} has been cancelled.`
        : delayMinutes > 0
          ? `DEMO: Running +${delayMinutes} min behind schedule.`
          : `DEMO: Running on schedule.`);

    return {
      trainNumber: leg.trainNumber,
      trainName: leg.trainName,
      runningState,
      delayMinutes,
      scheduledDeparture: leg.scheduledDeparture,
      estimatedDeparture: estDep,
      scheduledArrival: leg.scheduledArrival,
      estimatedArrival: estArr,
      currentStationCode: progressPercent > 50 ? leg.destinationStationCode : leg.originStationCode,
      currentStationName:
        progressPercent > 50 ? `Approaching ${leg.destinationStationName}` : `En route from ${leg.originStationName}`,
      progressPercent,
      platform: leg.arrivalPlatform || leg.departurePlatform,
      dataSource,
      lastUpdatedAt,
      fetchedAt,
      uncertaintyMinutes: delayMinutes > 15 ? 4 : 2,
      statusMessage,
    };
  }

  async getBatchTrainStatuses(
    legs: JourneyLeg[],
    nowIso?: string
  ): Promise<Record<string, TrainStatus>> {
    const entries = await Promise.all(
      legs.map(async (leg) => [leg.trainNumber, await this.getTrainStatus(leg, nowIso)] as const)
    );
    return Object.fromEntries(entries);
  }
}

/**
 * Live API adapter placeholder that cleanly implements the TrainDataProvider contract
 * when official rail API credentials (`RAIL_API_BASE_URL`, `RAIL_API_KEY`) are provided.
 */
export class LiveRailApiProvider implements TrainDataProvider {
  readonly providerName = 'official-rail-api-adapter';
  readonly isDemoMode = false;

  constructor(
    private readonly baseUrl: string,
    private readonly apiKey: string,
    private readonly fallbackDemo?: DemoTrainDataProvider
  ) {}

  async getTrainStatus(leg: JourneyLeg, nowIso?: string): Promise<TrainStatus> {
    const fetchedAt = nowIso ?? new Date().toISOString();
    try {
      const res = await fetch(`${this.baseUrl}/trains/${encodeURIComponent(leg.trainNumber)}/status`, {
        headers: { Authorization: `Bearer ${this.apiKey}` },
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) {
        throw new Error(`Rail API HTTP ${res.status}`);
      }
      const payload = (await res.json()) as Partial<TrainStatus>;
      return {
        trainNumber: leg.trainNumber,
        trainName: payload.trainName ?? leg.trainName,
        runningState: payload.runningState ?? 'UNKNOWN',
        delayMinutes: payload.delayMinutes ?? 0,
        scheduledDeparture: payload.scheduledDeparture ?? leg.scheduledDeparture,
        estimatedDeparture: payload.estimatedDeparture ?? leg.scheduledDeparture,
        scheduledArrival: payload.scheduledArrival ?? leg.scheduledArrival,
        estimatedArrival: payload.estimatedArrival ?? leg.scheduledArrival,
        progressPercent: payload.progressPercent ?? 0,
        platform: payload.platform ?? leg.arrivalPlatform,
        dataSource: 'LIVE',
        lastUpdatedAt: payload.lastUpdatedAt ?? fetchedAt,
        fetchedAt,
        uncertaintyMinutes: payload.uncertaintyMinutes ?? 2,
        statusMessage: payload.statusMessage ?? 'Live official rail feed.',
      };
    } catch (err) {
      if (this.fallbackDemo) {
        const cached = await this.fallbackDemo.getTrainStatus(leg, fetchedAt);
        return {
          ...cached,
          dataSource: 'UNAVAILABLE',
          runningState: 'UNKNOWN',
          statusMessage: `Official Rail API unreachable (${(err as Error).message}).`,
        };
      }
      return {
        trainNumber: leg.trainNumber,
        trainName: leg.trainName,
        runningState: 'UNKNOWN',
        delayMinutes: 0,
        scheduledDeparture: leg.scheduledDeparture,
        estimatedDeparture: leg.scheduledDeparture,
        scheduledArrival: leg.scheduledArrival,
        estimatedArrival: leg.scheduledArrival,
        progressPercent: 0,
        dataSource: 'UNAVAILABLE',
        lastUpdatedAt: fetchedAt,
        fetchedAt,
        uncertaintyMinutes: 15,
        statusMessage: `Live API error: ${(err as Error).message}`,
      };
    }
  }

  async getBatchTrainStatuses(
    legs: JourneyLeg[],
    nowIso?: string
  ): Promise<Record<string, TrainStatus>> {
    const entries = await Promise.all(
      legs.map(async (leg) => [leg.trainNumber, await this.getTrainStatus(leg, nowIso)] as const)
    );
    return Object.fromEntries(entries);
  }
}
