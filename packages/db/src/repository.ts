import {
  AlternativeRouteOption,
  ConnectionRiskAssessment,
  DemoSimulationState,
  Journey,
  NotificationRecord,
  PassengerLocationContext,
  StationInfo,
  TrainStatus,
  UserProfile,
} from '@fogmode/shared';

export interface StoredUserRecord extends UserProfile {
  passwordHash: string;
}

/**
 * Unified repository contract backed by either Amazon DynamoDB (single-table design
 * with GSI queries—zero table scans) or the local JSON persistence adapter.
 */
export interface FogModeRepository {
  // Users
  getUserById(userId: string): Promise<StoredUserRecord | null>;
  getUserByEmail(email: string): Promise<StoredUserRecord | null>;
  saveUser(user: StoredUserRecord): Promise<void>;

  // Journeys
  listJourneysByUser(userId: string): Promise<Journey[]>;
  listAllMonitoredJourneys(): Promise<Journey[]>;
  getJourney(userId: string, journeyId: string): Promise<Journey | null>;
  saveJourney(journey: Journey): Promise<void>;
  deleteJourney(userId: string, journeyId: string): Promise<boolean>;

  // Stations
  listStations(): Promise<StationInfo[]>;
  getStation(stationCode: string): Promise<StationInfo | null>;
  saveStation(station: StationInfo): Promise<void>;

  // Train status cache
  getTrainStatus(trainNumber: string): Promise<TrainStatus | null>;
  saveTrainStatus(status: TrainStatus): Promise<void>;

  // Risk history
  appendRiskAssessments(assessments: ConnectionRiskAssessment[]): Promise<void>;
  getRiskHistory(journeyId: string, limit?: number): Promise<ConnectionRiskAssessment[]>;
  getLatestRiskAssessments(journeyId: string): Promise<ConnectionRiskAssessment[]>;

  // Alternative routes
  saveAlternativeRoutes(journeyId: string, routes: AlternativeRouteOption[]): Promise<void>;
  getAlternativeRoutes(journeyId: string): Promise<AlternativeRouteOption[]>;

  // Notifications & alert history
  listNotifications(userId: string, limit?: number): Promise<NotificationRecord[]>;
  saveNotifications(notifications: NotificationRecord[]): Promise<void>;
  markNotificationRead(userId: string, notificationId: string, read: boolean): Promise<boolean>;
  markAllNotificationsRead(userId: string): Promise<number>;

  // Passenger location context
  saveLocationContext(userId: string, location: PassengerLocationContext): Promise<void>;
  getLocationContext(userId: string): Promise<PassengerLocationContext | null>;

  // Demo state
  getDemoState(): Promise<DemoSimulationState | null>;
  saveDemoState(state: DemoSimulationState): Promise<void>;
}

/**
 * Key builder helpers for the DynamoDB single-table model.
 */
export const DdbKeys = {
  userPk: (userId: string) => `USER#${userId}`,
  userProfileSk: () => 'PROFILE',
  emailGsiPk: (email: string) => `EMAIL#${email.toLowerCase()}`,
  journeySk: (journeyId: string) => `JOURNEY#${journeyId}`,
  monitoringGsiPk: (enabled: boolean) => `MONITORING#${enabled ? 'ACTIVE' : 'PAUSED'}`,
  journeyPk: (journeyId: string) => `JOURNEY#${journeyId}`,
  riskSk: (timestamp: string, connIdx: number) => `RISK#${timestamp}#${connIdx}`,
  altSk: (routeId: string) => `ALT#${routeId}`,
  notifSk: (timestamp: string, notificationId: string) => `NOTIF#${timestamp}#${notificationId}`,
  stationPk: (stationCode: string) => `STATION#${stationCode.toUpperCase()}`,
  stationListGsiPk: () => 'STATIONS',
  trainPk: (trainNumber: string) => `TRAIN#${trainNumber}`,
  locationSk: () => 'LOCATION',
  demoPk: () => 'DEMO#STATE',
};
