import { z } from 'zod';

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().email('Invalid email address'),
  password: passwordSchema,
  phone: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const emergencyRequirementsSchema = z.object({
  elderlyPassenger: z.boolean(),
  travelingWithChildren: z.boolean(),
  accessibilityRequired: z.boolean(),
  additionalTransferMinutes: z.number().min(0).max(90),
  notes: z.string().max(300).optional(),
});

export const journeyLegInputSchema = z.object({
  legId: z.string().optional(),
  sequence: z.number().int().min(0).optional(),
  trainNumber: z.string().min(2).max(20),
  trainName: z.string().min(2).max(100),
  originStationCode: z.string().min(2).max(10),
  originStationName: z.string().min(2).max(100),
  destinationStationCode: z.string().min(2).max(10),
  destinationStationName: z.string().min(2).max(100),
  scheduledDeparture: z.string().min(10),
  scheduledArrival: z.string().min(10),
  arrivalPlatform: z.string().max(16).optional(),
  departurePlatform: z.string().max(16).optional(),
  connectingStationCode: z.string().max(10).optional(),
  manualTransferOverrideMinutes: z.number().min(1).max(120).optional(),
});

export const createJourneySchema = z.object({
  title: z.string().min(2).max(120),
  legs: z.array(journeyLegInputSchema).min(2, 'A protected journey requires at least 2 connecting trains'),
  monitoringEnabled: z.boolean().optional(),
  emergencyOverride: emergencyRequirementsSchema.optional(),
});

export const updateJourneySchema = z.object({
  title: z.string().min(2).max(120).optional(),
  legs: z.array(journeyLegInputSchema).min(2).optional(),
  monitoringEnabled: z.boolean().optional(),
  status: z.enum(['ACTIVE', 'MONITORING_PAUSED', 'RECOVERED', 'COMPLETED', 'AT_RISK']).optional(),
  emergencyOverride: emergencyRequirementsSchema.optional(),
});

export const updatePreferencesSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  phone: z.string().max(30).optional(),
  preferences: z
    .object({
      walkingSpeed: z.enum(['SLOW', 'NORMAL', 'FAST']).optional(),
      safetyBufferMinutes: z.number().min(2).max(60).optional(),
      emergencyRequirements: emergencyRequirementsSchema.optional(),
      notifications: z
        .object({
          inAppEnabled: z.boolean().optional(),
          emailEnabled: z.boolean().optional(),
          smsEnabled: z.boolean().optional(),
          pushEnabled: z.boolean().optional(),
          cooldownMinutes: z.number().min(1).max(120).optional(),
          quietHoursEnabled: z.boolean().optional(),
          minimumRiskAlertLevel: z.enum(['GREEN', 'YELLOW', 'ORANGE', 'RED']).optional(),
        })
        .optional(),
      privacy: z
        .object({
          gpsConsentGranted: z.boolean().optional(),
          offlineCachingEnabled: z.boolean().optional(),
          autoSyncOnReconnect: z.boolean().optional(),
        })
        .optional(),
    })
    .optional(),
});

export const assistantMessageSchema = z.object({
  message: z.string().min(1).max(1000),
  journeyId: z.string().optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string(),
      })
    )
    .optional(),
});

export const demoTrainMutationSchema = z.object({
  trainNumber: z.string().min(2),
  delayMinutes: z.number().min(0).max(600).optional(),
  cancelled: z.boolean().optional(),
  estimatedArrivalOverride: z.string().optional(),
  apiUnavailable: z.boolean().optional(),
  staleMinutesAgo: z.number().min(0).max(360).optional(),
  statusMessage: z.string().optional(),
});

export const demoStationMutationSchema = z.object({
  stationCode: z.string().min(2),
  crowdLevel: z.enum(['LOW', 'MODERATE', 'HIGH', 'SEVERE', 'UNKNOWN']).optional(),
  transferOverrideMinutes: z.number().min(1).max(90).optional(),
});
