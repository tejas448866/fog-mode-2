export type DataSourceType =
  | 'LIVE'
  | 'DELAYED'
  | 'ESTIMATED'
  | 'CACHED'
  | 'SIMULATED'
  | 'UNAVAILABLE';

export type TrainRunningState =
  | 'ON_TIME'
  | 'DELAYED'
  | 'CANCELLED'
  | 'RESCHEDULED'
  | 'UNKNOWN';

export type RiskLevel = 'GREEN' | 'YELLOW' | 'ORANGE' | 'RED';

export type ConfidenceLevel = 'HIGH' | 'MEDIUM' | 'LOW' | 'UNCERTAIN';

export type WalkingSpeedProfile = 'SLOW' | 'NORMAL' | 'FAST';

export type CrowdLevel = 'LOW' | 'MODERATE' | 'HIGH' | 'SEVERE' | 'UNKNOWN';

export type AlertCategory =
  | 'MONITORING_STARTED'
  | 'TRAIN_DELAY_DETECTED'
  | 'CONNECTION_RISK_DETECTED'
  | 'HIGH_RISK_WARNING'
  | 'CONNECTION_LIKELY_MISSED'
  | 'ALTERNATIVE_ROUTE_AVAILABLE'
  | 'JOURNEY_RECOVERED'
  | 'UPDATED_JOURNEY_INFO';

export type NotificationChannel = 'IN_APP' | 'EMAIL' | 'SMS' | 'PUSH';

export interface EmergencyRequirements {
  elderlyPassenger: boolean;
  travelingWithChildren: boolean;
  accessibilityRequired: boolean;
  additionalTransferMinutes: number;
  notes?: string;
}

export interface NotificationPreferences {
  inAppEnabled: boolean;
  emailEnabled: boolean;
  smsEnabled: boolean;
  pushEnabled: boolean;
  cooldownMinutes: number;
  quietHoursEnabled: boolean;
  minimumRiskAlertLevel: RiskLevel;
}

export interface PrivacyPreferences {
  gpsConsentGranted: boolean;
  offlineCachingEnabled: boolean;
  autoSyncOnReconnect: boolean;
}

export interface UserPreferences {
  walkingSpeed: WalkingSpeedProfile;
  safetyBufferMinutes: number;
  emergencyRequirements: EmergencyRequirements;
  notifications: NotificationPreferences;
  privacy: PrivacyPreferences;
}

export interface UserProfile {
  userId: string;
  email: string;
  name: string;
  phone?: string;
  role: 'PASSENGER' | 'DEMO_JUDGE' | 'ADMIN';
  preferences: UserPreferences;
  createdAt: string;
  updatedAt: string;
}

export interface StationPlatformNode {
  platformNumber: string;
  zone: string;
  hasElevator: boolean;
  hasEscalator: boolean;
  stairsRequired: boolean;
  distanceToConcourseMeters: number;
}

export interface StationInfo {
  stationCode: string;
  name: string;
  city: string;
  lat: number;
  lng: number;
  complexityScore: number; // 1.0 (simple) to 2.0 (mega-hub)
  baseTransferMinutes: number;
  defaultWalkingMeters: number;
  hasLifts: boolean;
  accessibilityNotes: string;
  railwayAssistancePhone: string;
  peakHours: Array<{ startHour: number; endHour: number }>;
  currentCrowdLevel: CrowdLevel;
  crowdDataSource: DataSourceType;
  crowdUpdatedAt: string;
  platforms: StationPlatformNode[];
  indoorMapReady: boolean;
}

export interface JourneyLeg {
  legId: string;
  sequence: number;
  trainNumber: string;
  trainName: string;
  originStationCode: string;
  originStationName: string;
  destinationStationCode: string;
  destinationStationName: string;
  scheduledDeparture: string; // ISO timestamp
  scheduledArrival: string;   // ISO timestamp
  arrivalPlatform?: string;
  departurePlatform?: string;
  connectingStationCode?: string;
  manualTransferOverrideMinutes?: number;
}

export type JourneyStatus = 'ACTIVE' | 'MONITORING_PAUSED' | 'RECOVERED' | 'COMPLETED' | 'AT_RISK';

export interface Journey {
  journeyId: string;
  userId: string;
  title: string;
  status: JourneyStatus;
  monitoringEnabled: boolean;
  legs: JourneyLeg[];
  emergencyOverride?: EmergencyRequirements;
  lastEvaluatedAt?: string;
  overallRiskLevel: RiskLevel;
  createdAt: string;
  updatedAt: string;
}

export interface TrainStatus {
  trainNumber: string;
  trainName: string;
  runningState: TrainRunningState;
  delayMinutes: number;
  scheduledDeparture: string;
  estimatedDeparture: string;
  scheduledArrival: string;
  estimatedArrival: string;
  currentStationCode?: string;
  currentStationName?: string;
  progressPercent: number;
  platform?: string;
  dataSource: DataSourceType;
  lastUpdatedAt: string;
  fetchedAt: string;
  uncertaintyMinutes: number;
  statusMessage: string;
}

export interface RiskFactorBreakdown {
  key: string;
  label: string;
  minutesImpact: number;
  description: string;
}

export interface ConnectionRiskAssessment {
  assessmentId: string;
  journeyId: string;
  connectionIndex: number; // 0 = leg 0 -> leg 1
  fromLegId: string;
  toLegId: string;
  fromTrainNumber: string;
  toTrainNumber: string;
  interchangeStationCode: string;
  interchangeStationName: string;
  calculationTimestamp: string;
  inputDataTimestamps: {
    fromTrainUpdatedAt: string;
    toTrainUpdatedAt: string;
    crowdUpdatedAt: string;
  };
  estimatedArrival: string;
  connectingDeparture: string;
  availableConnectionMinutes: number;
  requiredTransferMinutes: number;
  safetyBufferMinutes: number;
  remainingBufferMinutes: number;
  missProbability: number; // 0 - 100
  riskLevel: RiskLevel;
  previousRiskLevel?: RiskLevel;
  confidenceLevel: ConfidenceLevel;
  isStaleData: boolean;
  isApiUnavailable: boolean;
  uncertaintyMinutes: number;
  cascadeAffected: boolean;
  explanation: string;
  factors: RiskFactorBreakdown[];
}

export interface AlternativeRouteLeg {
  trainNumber: string;
  trainName: string;
  originStationCode: string;
  originStationName: string;
  destinationStationCode: string;
  destinationStationName: string;
  scheduledDeparture: string;
  scheduledArrival: string;
  platform?: string;
  estimatedDelayMinutes: number;
  dataSource: DataSourceType;
}

export interface AlternativeRouteOption {
  routeId: string;
  journeyId: string;
  interchangeStations: string[];
  legs: AlternativeRouteLeg[];
  departureTime: string;
  expectedArrival: string;
  totalDurationMinutes: number;
  additionalWaitMinutes: number;
  transferCount: number;
  minimumTransferBufferMinutes: number;
  accessibilityCompatible: boolean;
  recommendationScore: number; // 0 - 100
  isRecommended: boolean;
  recommendationReason: string;
  dataSource: DataSourceType;
}

export interface NotificationRecord {
  notificationId: string;
  userId: string;
  journeyId?: string;
  category: AlertCategory;
  severity: RiskLevel | 'INFO';
  title: string;
  message: string;
  channelsAttempted: NotificationChannel[];
  channelsDelivered: NotificationChannel[];
  dedupeKey: string;
  read: boolean;
  createdAt: string;
  metadata?: Record<string, unknown>;
}

export interface PassengerLocationContext {
  consentGranted: boolean;
  mode: 'GPS' | 'MANUAL' | 'UNSET';
  lat?: number;
  lng?: number;
  nearestStationCode?: string;
  distanceToStationMeters?: number;
  estimatedWalkToStationMinutes?: number;
  updatedAt: string;
}

export interface AssistantChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  providerUsed?: 'BEDROCK' | 'DETERMINISTIC_FALLBACK';
  referencedJourneyId?: string;
  suggestedActions?: Array<{ label: string; route: string }>;
}

export interface DemoSimulationState {
  trainOverrides: Record<
    string,
    {
      delayMinutes?: number;
      cancelled?: boolean;
      estimatedArrivalOverride?: string;
      statusMessage?: string;
      apiUnavailable?: boolean;
      staleMinutesAgo?: number;
    }
  >;
  stationOverrides: Record<
    string,
    {
      crowdLevel?: CrowdLevel;
      transferOverrideMinutes?: number;
    }
  >;
  globalApiOutage: boolean;
  lastModifiedAt: string;
}

export interface MonitoringSnapshot {
  journey: Journey;
  trainStatuses: Record<string, TrainStatus>;
  riskAssessments: ConnectionRiskAssessment[];
  alternativeRoutes: AlternativeRouteOption[];
  stations: Record<string, StationInfo>;
  syncedAt: string;
  isOfflineSnapshot?: boolean;
}
