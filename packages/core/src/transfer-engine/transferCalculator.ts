import {
  CROWD_BUFFER_MINUTES,
  CrowdLevel,
  EmergencyRequirements,
  PassengerLocationContext,
  RiskFactorBreakdown,
  StationInfo,
  WALKING_SPEED_METERS_PER_MIN,
  WalkingSpeedProfile,
} from '@fogmode/shared';

export interface TransferCalculationInput {
  station?: StationInfo;
  fromPlatform?: string;
  toPlatform?: string;
  walkingSpeed: WalkingSpeedProfile;
  emergencyRequirements: EmergencyRequirements;
  crowdLevelOverride?: CrowdLevel;
  manualTransferOverrideMinutes?: number;
  passengerLocation?: PassengerLocationContext;
  referenceTimeIso?: string;
}

export interface TransferCalculationResult {
  totalTransferMinutes: number;
  walkingDistanceMeters: number;
  crowdLevelUsed: CrowdLevel;
  crowdDataSourceLabel: string;
  isManualOverride: boolean;
  factors: RiskFactorBreakdown[];
  explanation: string;
}

function isWithinPeakHour(station: StationInfo, isoTime: string): boolean {
  const hour = new Date(isoTime).getHours();
  return station.peakHours.some((slot) => hour >= slot.startHour && hour < slot.endHour);
}

/**
 * Estimates platform-to-platform walking and transfer time with transparent
 * factor attribution (distance, complexity, lifts/stairs, crowd, emergency profile).
 */
export function calculatePlatformTransferTime(
  input: TransferCalculationInput
): TransferCalculationResult {
  const factors: RiskFactorBreakdown[] = [];
  const station = input.station;

  if (
    typeof input.manualTransferOverrideMinutes === 'number' &&
    input.manualTransferOverrideMinutes > 0
  ) {
    factors.push({
      key: 'manual_override',
      label: 'Manual Transfer Override',
      minutesImpact: input.manualTransferOverrideMinutes,
      description: `User/station transfer override set to ${input.manualTransferOverrideMinutes} min.`,
    });

    const extraEmergency = input.emergencyRequirements.additionalTransferMinutes || 0;
    if (extraEmergency > 0) {
      factors.push({
        key: 'emergency_extra',
        label: 'Emergency Journey Buffer',
        minutesImpact: extraEmergency,
        description: 'Passenger-configured extra transfer time.',
      });
    }

    const total = Math.round((input.manualTransferOverrideMinutes + extraEmergency) * 10) / 10;
    return {
      totalTransferMinutes: total,
      walkingDistanceMeters: station?.defaultWalkingMeters ?? 250,
      crowdLevelUsed: input.crowdLevelOverride ?? station?.currentCrowdLevel ?? 'UNKNOWN',
      crowdDataSourceLabel: station?.crowdDataSource ?? 'UNAVAILABLE',
      isManualOverride: true,
      factors,
      explanation: `Manual transfer override (${input.manualTransferOverrideMinutes}m) plus ${extraEmergency}m emergency buffer.`,
    };
  }

  // 1. Estimate walking distance between platforms
  let distanceMeters = station?.defaultWalkingMeters ?? 240;
  const fromNode = station?.platforms.find((p) => p.platformNumber === input.fromPlatform);
  const toNode = station?.platforms.find((p) => p.platformNumber === input.toPlatform);

  if (fromNode && toNode) {
    if (fromNode.platformNumber === toNode.platformNumber) {
      distanceMeters = 35; // cross-platform same-island transfer
    } else if (fromNode.zone === toNode.zone) {
      distanceMeters = Math.abs(fromNode.distanceToConcourseMeters - toNode.distanceToConcourseMeters) + 60;
    } else {
      distanceMeters = fromNode.distanceToConcourseMeters + toNode.distanceToConcourseMeters + 50;
    }
  } else if (input.fromPlatform && input.toPlatform && input.fromPlatform === input.toPlatform) {
    distanceMeters = 35;
  }

  const speedMetersPerMin = WALKING_SPEED_METERS_PER_MIN[input.walkingSpeed] ?? 72;
  const walkMinutes = Math.max(2, Math.round((distanceMeters / speedMetersPerMin) * 10) / 10);

  factors.push({
    key: 'platform_walk',
    label: `Platform Walk (~${distanceMeters}m)`,
    minutesImpact: walkMinutes,
    description: `Walking at ${input.walkingSpeed.toLowerCase()} pace (${speedMetersPerMin} m/min)${
      input.fromPlatform && input.toPlatform
        ? ` from Platform ${input.fromPlatform} to Platform ${input.toPlatform}`
        : ''
    }.`,
  });

  // 2. Station complexity & concourse navigation
  const complexityScore = station?.complexityScore ?? 1.15;
  const complexityMinutes =
    Math.round(Math.max(1, (complexityScore - 1) * 6 + (station ? station.baseTransferMinutes * 0.25 : 2)) * 10) /
    10;
  factors.push({
    key: 'station_complexity',
    label: 'Station Wayfinding & Concourse',
    minutesImpact: complexityMinutes,
    description: `${station?.name ?? 'Interchange'} complexity factor ${complexityScore.toFixed(2)}x.`,
  });

  // 3. Stairs / Lifts / Accessibility
  let accessibilityMinutes = 0;
  const needsLift =
    input.emergencyRequirements.accessibilityRequired ||
    input.emergencyRequirements.elderlyPassenger ||
    input.emergencyRequirements.travelingWithChildren;

  if (needsLift) {
    const usesStairs = Boolean(fromNode?.stairsRequired || toNode?.stairsRequired);
    const hasLifts = station?.hasLifts ?? true;
    accessibilityMinutes = hasLifts ? (usesStairs ? 4 : 2.5) : 6;
    factors.push({
      key: 'accessibility_lifts',
      label: hasLifts ? 'Lift & Step-Free Routing' : 'Limited Lift Assistance Time',
      minutesImpact: accessibilityMinutes,
      description: hasLifts
        ? 'Added elevator wait and step-free concourse routing time.'
        : 'Station has limited lift coverage; added assistance margin.',
    });
  }

  // 4. Crowd-aware buffer (transparently attributed to data source or peak-hour schedule)
  const effectiveCrowdLevel: CrowdLevel =
    input.crowdLevelOverride ??
    (station
      ? station.crowdDataSource !== 'UNAVAILABLE'
        ? station.currentCrowdLevel
        : input.referenceTimeIso && isWithinPeakHour(station, input.referenceTimeIso)
          ? 'HIGH'
          : 'UNKNOWN'
      : 'UNKNOWN');

  const crowdBuffer = CROWD_BUFFER_MINUTES[effectiveCrowdLevel] ?? 2;
  const crowdSourceLabel =
    input.crowdLevelOverride
      ? 'SIMULATED'
      : station?.crowdDataSource ?? 'UNAVAILABLE';

  if (crowdBuffer > 0) {
    factors.push({
      key: 'crowd_buffer',
      label: `Crowd Buffer (${effectiveCrowdLevel})`,
      minutesImpact: crowdBuffer,
      description:
        crowdSourceLabel === 'UNAVAILABLE'
          ? 'Crowd feed unavailable; applied conservative uncertainty padding.'
          : `Crowd level ${effectiveCrowdLevel} (source: ${crowdSourceLabel}).`,
    });
  }

  // 5. Emergency Journey Mode additional requirements
  let emergencyMinutes = input.emergencyRequirements.additionalTransferMinutes || 0;
  if (input.emergencyRequirements.elderlyPassenger) emergencyMinutes += 3;
  if (input.emergencyRequirements.travelingWithChildren) emergencyMinutes += 2;
  if (input.emergencyRequirements.accessibilityRequired) emergencyMinutes += 3;

  if (emergencyMinutes > 0) {
    factors.push({
      key: 'emergency_mode',
      label: 'Emergency Journey Profile',
      minutesImpact: emergencyMinutes,
      description: 'Extra time for elderly/children/accessibility travel requirements.',
    });
  }

  const totalTransferMinutes =
    Math.round(factors.reduce((sum, f) => sum + f.minutesImpact, 0) * 10) / 10;

  return {
    totalTransferMinutes,
    walkingDistanceMeters: distanceMeters,
    crowdLevelUsed: effectiveCrowdLevel,
    crowdDataSourceLabel: crowdSourceLabel,
    isManualOverride: false,
    factors,
    explanation: `Estimated ${totalTransferMinutes} min transfer across ~${distanceMeters}m (${effectiveCrowdLevel} crowd, source: ${crowdSourceLabel}).`,
  };
}
