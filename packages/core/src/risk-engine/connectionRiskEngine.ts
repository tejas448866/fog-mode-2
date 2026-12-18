import {
  ConfidenceLevel,
  ConnectionRiskAssessment,
  CrowdLevel,
  DEFAULT_HYSTERESIS_MINUTES,
  Journey,
  JourneyLeg,
  PassengerLocationContext,
  RISK_SEVERITY_ORDER,
  RiskFactorBreakdown,
  RiskLevel,
  STALE_DATA_THRESHOLD_MINUTES,
  StationInfo,
  TrainStatus,
  UserPreferences,
} from '@fogmode/shared';
import { calculatePlatformTransferTime } from '../transfer-engine/transferCalculator.js';

export interface ConnectionEvaluationContext {
  journey: Journey;
  connectionIndex: number;
  fromLeg: JourneyLeg;
  toLeg: JourneyLeg;
  fromTrainStatus: TrainStatus;
  toTrainStatus: TrainStatus;
  interchangeStation?: StationInfo;
  preferences: UserPreferences;
  crowdLevelOverride?: CrowdLevel;
  passengerLocation?: PassengerLocationContext;
  previousAssessment?: ConnectionRiskAssessment;
  staleThresholdMinutes?: number;
  cascadeDelayMinutes?: number;
  nowIso?: string;
}

/**
 * Modular predictor interface so the deterministic rule-based model can be
 * swapped or augmented with an ML model in future milestones.
 */
export interface RiskPredictor {
  readonly modelName: string;
  evaluateConnection(ctx: ConnectionEvaluationContext): ConnectionRiskAssessment;
}

function minutesBetween(startIso: string, endIso: string): number {
  return Math.round(((new Date(endIso).getTime() - new Date(startIso).getTime()) / 60000) * 10) / 10;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function computeMissProbability(remainingBufferMinutes: number, uncertaintyMinutes: number): number {
  // Logistic curve centered at remainingBuffer = 0 (50% miss probability when buffer exactly 0)
  // Uncertainty widens the slope so stale/uncertain data avoids false 0% or 100% confidence.
  const scale = Math.max(2.5, 2.5 + uncertaintyMinutes * 0.45);
  const prob = 1 / (1 + Math.exp(remainingBufferMinutes / scale));
  return Math.round(clamp(prob * 100, 1, 99));
}

function classifyRiskWithHysteresis(
  remainingBufferMinutes: number,
  safetyBufferMinutes: number,
  previousRiskLevel?: RiskLevel
): RiskLevel {
  // Base thresholds on remainingBufferMinutes (after transfer & safety buffer):
  // >= 4 min: GREEN
  // 0 to < 4 min: YELLOW
  // -5 to < 0 min: ORANGE
  // < -5 min: RED
  const hysteresis = previousRiskLevel ? DEFAULT_HYSTERESIS_MINUTES : 0;

  let candidate: RiskLevel;
  if (remainingBufferMinutes >= 4) {
    candidate = 'GREEN';
  } else if (remainingBufferMinutes >= 0) {
    candidate = 'YELLOW';
  } else if (remainingBufferMinutes >= -5) {
    candidate = 'ORANGE';
  } else {
    candidate = 'RED';
  }

  if (!previousRiskLevel || candidate === previousRiskLevel) {
    return candidate;
  }

  // Only de-escalate (improve) if buffer improved beyond hysteresis margin
  const isImproving = RISK_SEVERITY_ORDER[candidate] < RISK_SEVERITY_ORDER[previousRiskLevel];
  if (isImproving) {
    if (previousRiskLevel === 'YELLOW' && remainingBufferMinutes < 4 + hysteresis) return 'YELLOW';
    if (previousRiskLevel === 'ORANGE' && remainingBufferMinutes < 0 + hysteresis) return 'ORANGE';
    if (previousRiskLevel === 'RED' && remainingBufferMinutes < -5 + hysteresis) return 'RED';
  }

  // Also guard if safetyBufferMinutes is unusually small
  if (safetyBufferMinutes > 0 && remainingBufferMinutes < -safetyBufferMinutes - 2) {
    return 'RED';
  }

  return candidate;
}

export class RuleBasedRiskPredictor implements RiskPredictor {
  readonly modelName = 'fogmode-rule-v2.0';

  evaluateConnection(ctx: ConnectionEvaluationContext): ConnectionRiskAssessment {
    const nowIso = ctx.nowIso ?? new Date().toISOString();
    const nowMs = new Date(nowIso).getTime();
    const staleThreshold = ctx.staleThresholdMinutes ?? STALE_DATA_THRESHOLD_MINUTES;

    const emergency = ctx.journey.emergencyOverride ?? ctx.preferences.emergencyRequirements;
    const safetyBuffer = Math.max(
      2,
      ctx.preferences.safetyBufferMinutes +
        (emergency.elderlyPassenger || emergency.accessibilityRequired ? 3 : 0)
    );

    const fromUpdatedMs = new Date(ctx.fromTrainStatus.lastUpdatedAt).getTime();
    const toUpdatedMs = new Date(ctx.toTrainStatus.lastUpdatedAt).getTime();
    const fromAgeMinutes = Math.max(0, (nowMs - fromUpdatedMs) / 60000);
    const toAgeMinutes = Math.max(0, (nowMs - toUpdatedMs) / 60000);

    const isApiUnavailable =
      ctx.fromTrainStatus.dataSource === 'UNAVAILABLE' ||
      ctx.toTrainStatus.dataSource === 'UNAVAILABLE' ||
      ctx.fromTrainStatus.runningState === 'UNKNOWN' ||
      ctx.toTrainStatus.runningState === 'UNKNOWN';

    const isStaleData =
      !isApiUnavailable &&
      (fromAgeMinutes > staleThreshold ||
        toAgeMinutes > staleThreshold ||
        ctx.fromTrainStatus.dataSource === 'CACHED' ||
        ctx.toTrainStatus.dataSource === 'CACHED');

    const interchangeCode =
      ctx.fromLeg.connectingStationCode || ctx.fromLeg.destinationStationCode;
    const interchangeName =
      ctx.interchangeStation?.name || ctx.fromLeg.destinationStationName;

    const transfer = calculatePlatformTransferTime({
      station: ctx.interchangeStation,
      fromPlatform: ctx.fromLeg.arrivalPlatform,
      toPlatform: ctx.toLeg.departurePlatform,
      walkingSpeed: ctx.preferences.walkingSpeed,
      emergencyRequirements: emergency,
      crowdLevelOverride: ctx.crowdLevelOverride,
      manualTransferOverrideMinutes: ctx.fromLeg.manualTransferOverrideMinutes,
      passengerLocation: ctx.passengerLocation,
      referenceTimeIso: ctx.fromTrainStatus.estimatedArrival,
    });

    // Delay propagation & cascade impact
    const cascadeDelay = ctx.cascadeDelayMinutes ?? 0;
    const effectiveFromEtaIso =
      cascadeDelay > 0
        ? new Date(
            Math.max(
              new Date(ctx.fromTrainStatus.estimatedArrival).getTime(),
              new Date(ctx.fromLeg.scheduledArrival).getTime() + cascadeDelay * 60000
            )
          ).toISOString()
        : ctx.fromTrainStatus.estimatedArrival;

    const connectingDepartureIso = ctx.toTrainStatus.estimatedDeparture || ctx.toLeg.scheduledDeparture;
    const availableConnectionMinutes = minutesBetween(effectiveFromEtaIso, connectingDepartureIso);

    // Uncertainty calculation
    let uncertaintyMinutes =
      (ctx.fromTrainStatus.uncertaintyMinutes ?? 2) + (ctx.toTrainStatus.uncertaintyMinutes ?? 1);
    if (isStaleData) {
      uncertaintyMinutes += Math.min(12, Math.round(Math.max(fromAgeMinutes, toAgeMinutes) / 3));
    }
    if (isApiUnavailable) {
      uncertaintyMinutes += 15;
    }

    const factors: RiskFactorBreakdown[] = [...transfer.factors];
    if (ctx.fromTrainStatus.delayMinutes > 0) {
      factors.push({
        key: 'incoming_delay',
        label: `Train ${ctx.fromLeg.trainNumber} Delay`,
        minutesImpact: ctx.fromTrainStatus.delayMinutes,
        description: `Incoming train delayed by +${ctx.fromTrainStatus.delayMinutes} min.`,
      });
    }
    if (ctx.toTrainStatus.delayMinutes > 0) {
      factors.push({
        key: 'connecting_delay',
        label: `Train ${ctx.toLeg.trainNumber} Outbound Delay`,
        minutesImpact: -ctx.toTrainStatus.delayMinutes,
        description: `Connecting train departs +${ctx.toTrainStatus.delayMinutes} min later, partially offsetting risk.`,
      });
    }
    if (cascadeDelay > 0) {
      factors.push({
        key: 'cascade_propagation',
        label: 'Upstream Cascade Propagation',
        minutesImpact: cascadeDelay,
        description: `Upstream leg delay propagated (+${cascadeDelay} min impact).`,
      });
    }

    // Cancelled trains override buffer math
    const fromCancelled = ctx.fromTrainStatus.runningState === 'CANCELLED';
    const toCancelled = ctx.toTrainStatus.runningState === 'CANCELLED';

    let remainingBufferMinutes =
      Math.round((availableConnectionMinutes - transfer.totalTransferMinutes - safetyBuffer) * 10) / 10;

    // Incorporate GPS distance warning for Leg 0 boarding if passenger is far from origin station
    if (
      ctx.connectionIndex === 0 &&
      ctx.passengerLocation?.consentGranted &&
      typeof ctx.passengerLocation.estimatedWalkToStationMinutes === 'number'
    ) {
      const minsToDeparture = minutesBetween(nowIso, ctx.fromTrainStatus.estimatedDeparture);
      if (ctx.passengerLocation.estimatedWalkToStationMinutes > minsToDeparture - 3) {
        factors.push({
          key: 'gps_station_approach',
          label: 'Station Approach Time (GPS)',
          minutesImpact: ctx.passengerLocation.estimatedWalkToStationMinutes,
          description: `You are ${ctx.passengerLocation.distanceToStationMeters}m (~${ctx.passengerLocation.estimatedWalkToStationMinutes}m walk) from boarding station.`,
        });
      }
    }

    let riskLevel: RiskLevel;
    let missProbability: number;
    let confidenceLevel: ConfidenceLevel;
    let explanation: string;

    if (fromCancelled || toCancelled) {
      riskLevel = 'RED';
      missProbability = 99;
      confidenceLevel = 'HIGH';
      remainingBufferMinutes = Math.min(-15, remainingBufferMinutes);
      explanation = toCancelled
        ? `Connecting train ${ctx.toLeg.trainNumber} (${ctx.toLeg.trainName}) is CANCELLED. Immediate alternative route recovery required.`
        : `Inbound train ${ctx.fromLeg.trainNumber} (${ctx.fromLeg.trainName}) is CANCELLED. Downstream connection cannot be completed as scheduled.`;
    } else if (isApiUnavailable) {
      // Never pretend an uncertain/unavailable feed is accurate
      riskLevel = remainingBufferMinutes < 0 ? 'ORANGE' : 'YELLOW';
      missProbability = clamp(computeMissProbability(remainingBufferMinutes, uncertaintyMinutes), 25, 85);
      confidenceLevel = 'UNCERTAIN';
      explanation = `Live train status is currently UNAVAILABLE. Prediction relies on scheduled timetable with ±${uncertaintyMinutes}m uncertainty. Verify station departure boards.`;
    } else {
      riskLevel = classifyRiskWithHysteresis(
        remainingBufferMinutes,
        safetyBuffer,
        ctx.previousAssessment?.riskLevel
      );
      missProbability = computeMissProbability(remainingBufferMinutes, uncertaintyMinutes);

      if (isStaleData) {
        confidenceLevel = 'LOW';
      } else if (uncertaintyMinutes <= 4) {
        confidenceLevel = 'HIGH';
      } else {
        confidenceLevel = 'MEDIUM';
      }

      // If data is stale and risk was GREEN, elevate at least to YELLOW so we warn of uncertainty
      if (isStaleData && riskLevel === 'GREEN' && remainingBufferMinutes < 10) {
        riskLevel = 'YELLOW';
      }

      const staleNote = isStaleData
        ? ` Note: Train feed is stale (${Math.round(Math.max(fromAgeMinutes, toAgeMinutes))}m old), adding ±${uncertaintyMinutes}m uncertainty.`
        : '';

      if (riskLevel === 'GREEN') {
        explanation = `Safe connection at ${interchangeName}: ${availableConnectionMinutes}m available vs ${transfer.totalTransferMinutes}m transfer + ${safetyBuffer}m buffer (+${remainingBufferMinutes}m spare margin).${staleNote}`;
      } else if (riskLevel === 'YELLOW') {
        explanation = `Connection at risk at ${interchangeName}: only ${remainingBufferMinutes}m spare margin after ${transfer.totalTransferMinutes}m transfer and ${safetyBuffer}m buffer.${staleNote}`;
      } else if (riskLevel === 'ORANGE') {
        explanation = `High probability (${missProbability}%) of missing ${ctx.toLeg.trainNumber} at ${interchangeName}: connection falls ${Math.abs(
          remainingBufferMinutes
        )}m short of required transfer + safety buffer.${staleNote}`;
      } else {
        explanation = `Connection likely missed at ${interchangeName}: ${availableConnectionMinutes}m available is insufficient for ${transfer.totalTransferMinutes}m platform transfer (${missProbability}% miss probability).${staleNote}`;
      }
    }

    return {
      assessmentId: `risk_${ctx.journey.journeyId}_${ctx.connectionIndex}_${nowMs}`,
      journeyId: ctx.journey.journeyId,
      connectionIndex: ctx.connectionIndex,
      fromLegId: ctx.fromLeg.legId,
      toLegId: ctx.toLeg.legId,
      fromTrainNumber: ctx.fromLeg.trainNumber,
      toTrainNumber: ctx.toLeg.trainNumber,
      interchangeStationCode: interchangeCode,
      interchangeStationName: interchangeName,
      calculationTimestamp: nowIso,
      inputDataTimestamps: {
        fromTrainUpdatedAt: ctx.fromTrainStatus.lastUpdatedAt,
        toTrainUpdatedAt: ctx.toTrainStatus.lastUpdatedAt,
        crowdUpdatedAt: ctx.interchangeStation?.crowdUpdatedAt ?? nowIso,
      },
      estimatedArrival: effectiveFromEtaIso,
      connectingDeparture: connectingDepartureIso,
      availableConnectionMinutes,
      requiredTransferMinutes: transfer.totalTransferMinutes,
      safetyBufferMinutes: safetyBuffer,
      remainingBufferMinutes,
      missProbability,
      riskLevel,
      previousRiskLevel: ctx.previousAssessment?.riskLevel,
      confidenceLevel,
      isStaleData,
      isApiUnavailable,
      uncertaintyMinutes,
      cascadeAffected: cascadeDelay > 0,
      explanation,
      factors,
    };
  }
}

export class ConnectionRiskEngine {
  constructor(private readonly predictor: RiskPredictor = new RuleBasedRiskPredictor()) {}

  getModelName(): string {
    return this.predictor.modelName;
  }

  evaluateJourney(params: {
    journey: Journey;
    trainStatuses: Record<string, TrainStatus>;
    stations: Record<string, StationInfo>;
    preferences: UserPreferences;
    crowdOverrides?: Record<string, CrowdLevel>;
    passengerLocation?: PassengerLocationContext;
    previousAssessments?: ConnectionRiskAssessment[];
    staleThresholdMinutes?: number;
    nowIso?: string;
  }): {
    assessments: ConnectionRiskAssessment[];
    overallRiskLevel: RiskLevel;
  } {
    const assessments: ConnectionRiskAssessment[] = [];
    let propagatedCascadeDelay = 0;

    for (let i = 0; i < params.journey.legs.length - 1; i++) {
      const fromLeg = params.journey.legs[i];
      const toLeg = params.journey.legs[i + 1];

      const fromStatus = params.trainStatuses[fromLeg.trainNumber];
      const toStatus = params.trainStatuses[toLeg.trainNumber];

      const interchangeCode = fromLeg.connectingStationCode || fromLeg.destinationStationCode;
      const station = params.stations[interchangeCode];
      const prev = params.previousAssessments?.find((a) => a.connectionIndex === i);

      const assessment = this.predictor.evaluateConnection({
        journey: params.journey,
        connectionIndex: i,
        fromLeg,
        toLeg,
        fromTrainStatus: fromStatus,
        toTrainStatus: toStatus,
        interchangeStation: station,
        preferences: params.preferences,
        crowdLevelOverride: params.crowdOverrides?.[interchangeCode],
        passengerLocation: params.passengerLocation,
        previousAssessment: prev,
        staleThresholdMinutes: params.staleThresholdMinutes,
        cascadeDelayMinutes: propagatedCascadeDelay,
        nowIso: params.nowIso,
      });

      assessments.push(assessment);

      // Multi-connection protection: if connection i is ORANGE/RED/CANCELLED,
      // estimate minimum downstream slip so downstream legs reflect cascade exposure.
      if (assessment.riskLevel === 'RED' || assessment.riskLevel === 'ORANGE') {
        const shortfall = Math.max(0, Math.ceil(assessment.requiredTransferMinutes - assessment.availableConnectionMinutes));
        propagatedCascadeDelay = Math.max(propagatedCascadeDelay, shortfall + 15);
      }
    }

    const overallRiskLevel = assessments.reduce<RiskLevel>(
      (worst, curr) =>
        RISK_SEVERITY_ORDER[curr.riskLevel] > RISK_SEVERITY_ORDER[worst] ? curr.riskLevel : worst,
      'GREEN'
    );

    return { assessments, overallRiskLevel };
  }
}
