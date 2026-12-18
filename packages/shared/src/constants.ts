import { RiskLevel, UserPreferences, WalkingSpeedProfile } from './types.js';

export const WALKING_SPEED_METERS_PER_MIN: Record<WalkingSpeedProfile, number> = {
  SLOW: 48,   // ~0.8 m/s
  NORMAL: 72, // ~1.2 m/s
  FAST: 96,   // ~1.6 m/s
};

export const CROWD_BUFFER_MINUTES: Record<string, number> = {
  LOW: 0,
  MODERATE: 2,
  HIGH: 5,
  SEVERE: 9,
  UNKNOWN: 3, // conservative uncertainty padding
};

export const RISK_SEVERITY_ORDER: Record<RiskLevel, number> = {
  GREEN: 0,
  YELLOW: 1,
  ORANGE: 2,
  RED: 3,
};

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  walkingSpeed: 'NORMAL',
  safetyBufferMinutes: 6,
  emergencyRequirements: {
    elderlyPassenger: false,
    travelingWithChildren: false,
    accessibilityRequired: false,
    additionalTransferMinutes: 0,
  },
  notifications: {
    inAppEnabled: true,
    emailEnabled: true,
    smsEnabled: false,
    pushEnabled: true,
    cooldownMinutes: 10,
    quietHoursEnabled: false,
    minimumRiskAlertLevel: 'YELLOW',
  },
  privacy: {
    gpsConsentGranted: false,
    offlineCachingEnabled: true,
    autoSyncOnReconnect: true,
  },
};

export const STALE_DATA_THRESHOLD_MINUTES = 10;
export const DEFAULT_HYSTERESIS_MINUTES = 2;
