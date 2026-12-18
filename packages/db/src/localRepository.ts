import fs from 'node:fs';
import path from 'node:path';
import {
  AlternativeRouteOption,
  ConnectionRiskAssessment,
  DemoSimulationState,
  Journey,
  NotificationRecord,
  PassengerLocationContext,
  StationInfo,
  TrainStatus,
} from '@fogmode/shared';
import { FogModeRepository, StoredUserRecord } from './repository.js';

interface LocalDatabaseSchema {
  users: Record<string, StoredUserRecord>;
  journeys: Record<string, Journey>; // keyed by `${userId}::${journeyId}`
  stations: Record<string, StationInfo>;
  trainStatuses: Record<string, TrainStatus>;
  riskHistory: Record<string, ConnectionRiskAssessment[]>; // keyed by journeyId
  alternativeRoutes: Record<string, AlternativeRouteOption[]>; // keyed by journeyId
  notifications: Record<string, NotificationRecord[]>; // keyed by userId
  locations: Record<string, PassengerLocationContext>; // keyed by userId
  demoState: DemoSimulationState | null;
}

const EMPTY_DB: LocalDatabaseSchema = {
  users: {},
  journeys: {},
  stations: {},
  trainStatuses: {},
  riskHistory: {},
  alternativeRoutes: {},
  notifications: {},
  locations: {},
  demoState: null,
};

export class LocalFileRepository implements FogModeRepository {
  private data: LocalDatabaseSchema;

  constructor(private readonly filePath?: string) {
    if (filePath && fs.existsSync(filePath)) {
      try {
        const raw = fs.readFileSync(filePath, 'utf-8');
        this.data = { ...structuredClone(EMPTY_DB), ...JSON.parse(raw) };
      } catch {
        this.data = structuredClone(EMPTY_DB);
      }
    } else {
      this.data = structuredClone(EMPTY_DB);
    }
  }

  private persist(): void {
    if (!this.filePath) return;
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), 'utf-8');
  }

  async getUserById(userId: string): Promise<StoredUserRecord | null> {
    return this.data.users[userId] ? structuredClone(this.data.users[userId]) : null;
  }

  async getUserByEmail(email: string): Promise<StoredUserRecord | null> {
    const normalized = email.toLowerCase();
    const found = Object.values(this.data.users).find(
      (u) => u.email.toLowerCase() === normalized
    );
    return found ? structuredClone(found) : null;
  }

  async saveUser(user: StoredUserRecord): Promise<void> {
    this.data.users[user.userId] = structuredClone(user);
    this.persist();
  }

  async listJourneysByUser(userId: string): Promise<Journey[]> {
    return Object.values(this.data.journeys)
      .filter((j) => j.userId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((j) => structuredClone(j));
  }

  async listAllMonitoredJourneys(): Promise<Journey[]> {
    return Object.values(this.data.journeys)
      .filter((j) => j.monitoringEnabled && j.status !== 'COMPLETED')
      .map((j) => structuredClone(j));
  }

  async getJourney(userId: string, journeyId: string): Promise<Journey | null> {
    const j = this.data.journeys[`${userId}::${journeyId}`];
    return j ? structuredClone(j) : null;
  }

  async saveJourney(journey: Journey): Promise<void> {
    this.data.journeys[`${journey.userId}::${journey.journeyId}`] = structuredClone(journey);
    this.persist();
  }

  async deleteJourney(userId: string, journeyId: string): Promise<boolean> {
    const key = `${userId}::${journeyId}`;
    if (!this.data.journeys[key]) return false;
    delete this.data.journeys[key];
    delete this.data.riskHistory[journeyId];
    delete this.data.alternativeRoutes[journeyId];
    this.persist();
    return true;
  }

  async listStations(): Promise<StationInfo[]> {
    return Object.values(this.data.stations)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((s) => structuredClone(s));
  }

  async getStation(stationCode: string): Promise<StationInfo | null> {
    const s = this.data.stations[stationCode.toUpperCase()];
    return s ? structuredClone(s) : null;
  }

  async saveStation(station: StationInfo): Promise<void> {
    this.data.stations[station.stationCode.toUpperCase()] = structuredClone(station);
    this.persist();
  }

  async getTrainStatus(trainNumber: string): Promise<TrainStatus | null> {
    const t = this.data.trainStatuses[trainNumber];
    return t ? structuredClone(t) : null;
  }

  async saveTrainStatus(status: TrainStatus): Promise<void> {
    this.data.trainStatuses[status.trainNumber] = structuredClone(status);
    this.persist();
  }

  async appendRiskAssessments(assessments: ConnectionRiskAssessment[]): Promise<void> {
    if (assessments.length === 0) return;
    for (const a of assessments) {
      const list = this.data.riskHistory[a.journeyId] ?? [];
      list.unshift(structuredClone(a));
      this.data.riskHistory[a.journeyId] = list.slice(0, 150);
    }
    this.persist();
  }

  async getRiskHistory(journeyId: string, limit = 50): Promise<ConnectionRiskAssessment[]> {
    return (this.data.riskHistory[journeyId] ?? [])
      .slice(0, limit)
      .map((a) => structuredClone(a));
  }

  async getLatestRiskAssessments(journeyId: string): Promise<ConnectionRiskAssessment[]> {
    const history = this.data.riskHistory[journeyId] ?? [];
    const latestByConn = new Map<number, ConnectionRiskAssessment>();
    for (const item of history) {
      if (!latestByConn.has(item.connectionIndex)) {
        latestByConn.set(item.connectionIndex, structuredClone(item));
      }
    }
    return [...latestByConn.values()].sort((a, b) => a.connectionIndex - b.connectionIndex);
  }

  async saveAlternativeRoutes(journeyId: string, routes: AlternativeRouteOption[]): Promise<void> {
    this.data.alternativeRoutes[journeyId] = structuredClone(routes);
    this.persist();
  }

  async getAlternativeRoutes(journeyId: string): Promise<AlternativeRouteOption[]> {
    return (this.data.alternativeRoutes[journeyId] ?? []).map((r) => structuredClone(r));
  }

  async listNotifications(userId: string, limit = 100): Promise<NotificationRecord[]> {
    return (this.data.notifications[userId] ?? [])
      .slice(0, limit)
      .map((n) => structuredClone(n));
  }

  async saveNotifications(notifications: NotificationRecord[]): Promise<void> {
    if (notifications.length === 0) return;
    for (const n of notifications) {
      const list = this.data.notifications[n.userId] ?? [];
      list.unshift(structuredClone(n));
      this.data.notifications[n.userId] = list.slice(0, 200);
    }
    this.persist();
  }

  async markNotificationRead(
    userId: string,
    notificationId: string,
    read: boolean
  ): Promise<boolean> {
    const list = this.data.notifications[userId] ?? [];
    const target = list.find((n) => n.notificationId === notificationId);
    if (!target) return false;
    target.read = read;
    this.persist();
    return true;
  }

  async markAllNotificationsRead(userId: string): Promise<number> {
    const list = this.data.notifications[userId] ?? [];
    let count = 0;
    for (const n of list) {
      if (!n.read) {
        n.read = true;
        count++;
      }
    }
    if (count > 0) this.persist();
    return count;
  }

  async saveLocationContext(userId: string, location: PassengerLocationContext): Promise<void> {
    this.data.locations[userId] = structuredClone(location);
    this.persist();
  }

  async getLocationContext(userId: string): Promise<PassengerLocationContext | null> {
    const loc = this.data.locations[userId];
    return loc ? structuredClone(loc) : null;
  }

  async getDemoState(): Promise<DemoSimulationState | null> {
    return this.data.demoState ? structuredClone(this.data.demoState) : null;
  }

  async saveDemoState(state: DemoSimulationState): Promise<void> {
    this.data.demoState = structuredClone(state);
    this.persist();
  }
}
