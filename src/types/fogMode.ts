export type RiskLevel = 'GREEN' | 'YELLOW' | 'ORANGE' | 'RED';
export type ConfidenceLevel = 'HIGH' | 'MEDIUM' | 'LOW' | 'UNCERTAIN';
export type DataSource = 'LIVE' | 'DELAYED' | 'ESTIMATED' | 'CACHED' | 'SIMULATED' | 'UNAVAILABLE';
export type CrowdLevel = 'LOW' | 'MODERATE' | 'HIGH' | 'SEVERE' | 'UNKNOWN';
export type RunningState = 'ON_TIME' | 'DELAYED' | 'CANCELLED' | 'ARRIVED' | 'UNAVAILABLE';

export interface UserPreferences {
  walkingSpeed: 'SLOW' | 'NORMAL' | 'FAST';
  safetyBufferMinutes: number;
  emergencyRequirements: {
    elderlyPassenger: boolean;
    travelingWithChildren: boolean;
    accessibilityRequired: boolean;
    additionalTransferMinutes: number;
    notes?: string;
  };
  notifications: {
    inAppEnabled: boolean;
    emailEnabled: boolean;
    smsEnabled: boolean;
    pushEnabled: boolean;
    cooldownMinutes: number;
    minimumRiskAlertLevel: 'YELLOW' | 'ORANGE' | 'RED';
  };
  privacy: {
    gpsConsentGranted: boolean;
    offlineCachingEnabled: boolean;
    autoSyncOnReconnect: boolean;
  };
}

export interface UserProfile {
  userId: string;
  name: string;
  email: string;
  phone?: string;
  preferences: UserPreferences;
}

export interface StationInfo {
  stationCode: string;
  name: string;
  city: string;
  country: string;
  baseTransferMinutes: number;
  currentCrowdLevel: CrowdLevel;
  crowdDataSource: string;
  accessibilityNotes: string;
  railwayAssistancePhone: string;
  lat: number;
  lng: number;
}

export interface TrainLeg {
  legId: string;
  sequence: number;
  trainNumber: string;
  trainName: string;
  originStationCode: string;
  originStationName: string;
  destinationStationCode: string;
  destinationStationName: string;
  scheduledDeparture: string;
  scheduledArrival: string;
  departurePlatform?: string;
  arrivalPlatform?: string;
  manualTransferOverrideMinutes?: number;
}

export type DataMode = 'DEMO' | 'LIVE_IRCTC';

export interface LiveApiQuota {
  remaining?: number;
  limit?: number;
  lastFetchedAt?: string;
  cached?: boolean;
}

export interface LiveStopInfo {
  stationCode: string;
  stationName: string;
  sta: string;
  std: string;
  eta: string;
  etd: string;
  delayMinutes: number;
  departureDelayMinutes?: number;
  day?: number;
  platform?: string;
  lat?: number;
  lng?: number;
  passed?: boolean;
  current?: boolean;
}

export interface LiveProviderMeta {
  trainName?: string;
  trainStartDate?: string;
  sourceStationCode?: string;
  destinationStationCode?: string;
  currentStationCode?: string;
  currentStationName?: string;
  platform?: string;
  statusAsOf?: string;
  dataFrom?: string;
  aheadDistanceText?: string;
  advisoryMessage?: string;
  stops?: LiveStopInfo[];
}

export interface TrainStatus {
  trainNumber: string;
  runningState: RunningState;
  delayMinutes: number;
  estimatedDeparture: string;
  estimatedArrival: string;
  dataSource: DataSource;
  lastUpdatedAt: string;
  progressPercent: number;
  useExactLiveTimes?: boolean;
  liveMeta?: LiveProviderMeta;
}

export interface RiskFactor {
  key: string;
  label: string;
  description: string;
  minutesImpact: number;
}

export interface RiskAssessment {
  assessmentId: string;
  connectionIndex: number;
  fromTrainNumber: string;
  toTrainNumber: string;
  interchangeStationCode: string;
  interchangeStationName: string;
  availableConnectionMinutes: number;
  requiredTransferMinutes: number;
  safetyBufferMinutes: number;
  remainingBufferMinutes: number;
  riskLevel: RiskLevel;
  confidenceLevel: ConfidenceLevel;
  missProbability: number;
  uncertaintyMinutes: number;
  cascadeAffected: boolean;
  explanation: string;
  factors: RiskFactor[];
  calculationTimestamp: string;
  inputDataTimestamps: {
    fromTrainUpdatedAt: string;
    toTrainUpdatedAt: string;
  };
}

export interface AlternativeRoute {
  routeId: string;
  isRecommended: boolean;
  recommendationScore: number;
  recommendationReason: string;
  departureTime: string;
  expectedArrival: string;
  totalDurationMinutes: number;
  additionalWaitMinutes: number;
  transferCount: number;
  interchangeStations: string[];
  dataSource: DataSource;
  accessibilityCompliant: boolean;
  legs: TrainLeg[];
}

export interface Journey {
  journeyId: string;
  title: string;
  status: 'ACTIVE' | 'RECOVERED' | 'COMPLETED';
  monitoringEnabled: boolean;
  overallRiskLevel: RiskLevel;
  emergencyOverride: UserPreferences['emergencyRequirements'];
  legs: TrainLeg[];
}

export interface JourneySnapshot {
  journey: Journey;
  trainStatuses: Record<string, TrainStatus>;
  riskAssessments: RiskAssessment[];
  alternativeRoutes: AlternativeRoute[];
  stations: Record<string, StationInfo>;
  syncedAt: string;
  isOfflineSnapshot?: boolean;
}

export interface NotificationItem {
  notificationId: string;
  journeyId: string;
  title: string;
  message: string;
  category:
    | 'CONNECTION_RISK_DETECTED'
    | 'HIGH_RISK_WARNING'
    | 'CONNECTION_LIKELY_MISSED'
    | 'TRAIN_DELAY_DETECTED'
    | 'ALTERNATIVE_ROUTE_AVAILABLE'
    | 'JOURNEY_RECOVERED';
  channelsDelivered: string[];
  dedupeKey: string;
  read: boolean;
  createdAt: string;
}

export interface NotificationReceipt {
  channel: 'IN_APP' | 'EMAIL' | 'SMS' | 'PUSH';
  status: 'DELIVERED' | 'SIMULATED' | 'COOLDOWN_SUPPRESSED';
  detail: string;
  timestamp: string;
}

export interface LocationState {
  consentGranted: boolean;
  mode: 'OFF' | 'GPS' | 'MANUAL';
  nearestStationCode?: string;
  distanceToStationMeters?: number;
  estimatedWalkToStationMinutes?: number;
}

export interface DemoSimulationState {
  globalApiOutage: boolean;
  trainOverrides: Record<
    string,
    {
      delayMinutes: number;
      cancelled: boolean;
      staleMinutesAgo: number;
    }
  >;
  stationOverrides: Record<
    string,
    {
      crowdLevel: CrowdLevel;
      transferOverrideMinutes: number;
    }
  >;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  providerUsed?: 'BEDROCK' | 'DETERMINISTIC_FALLBACK';
  suggestedActions?: { label: string; route: string }[];
}
