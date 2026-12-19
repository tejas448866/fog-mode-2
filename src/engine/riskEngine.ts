import type {
  AlternativeRoute,
  ConfidenceLevel,
  CrowdLevel,
  DemoSimulationState,
  Journey,
  JourneySnapshot,
  RiskAssessment,
  RiskFactor,
  RiskLevel,
  StationInfo,
  TrainLeg,
  TrainStatus,
  UserPreferences
} from '../types/fogMode';

export const minutesFromNowIso = (minutes: number): string => {
  const d = new Date(Date.now() + minutes * 60_000);
  d.setSeconds(0, 0);
  return d.toISOString();
};

export const BASE_STATIONS: StationInfo[] = [
  {
    stationCode: 'STP',
    name: 'London St Pancras Int’l',
    city: 'London',
    country: 'UK',
    baseTransferMinutes: 8,
    currentCrowdLevel: 'MODERATE',
    crowdDataSource: 'Eurostar Gate Telemetry',
    accessibilityNotes: 'Step-free lifts at concourse & International Platforms 5–10',
    railwayAssistancePhone: '+44 3432 186 186',
    lat: 51.5319,
    lng: -0.1263
  },
  {
    stationCode: 'BRU',
    name: 'Brussels-Midi / Zuid',
    city: 'Brussels',
    country: 'BE',
    baseTransferMinutes: 11,
    currentCrowdLevel: 'HIGH',
    crowdDataSource: 'SNCB Concourse Flow',
    accessibilityNotes: 'Step-free underpass lifts connecting Eurostar terminal to Platforms 1–6',
    railwayAssistancePhone: '+32 2 528 28 28',
    lat: 50.8357,
    lng: 4.3365
  },
  {
    stationCode: 'FRA',
    name: 'Frankfurt (Main) Hbf',
    city: 'Frankfurt',
    country: 'DE',
    baseTransferMinutes: 10,
    currentCrowdLevel: 'MODERATE',
    crowdDataSource: 'DB StationPulse',
    accessibilityNotes: 'Level-access main concourse & tactile guidance paths',
    railwayAssistancePhone: '+49 30 65212888',
    lat: 50.1072,
    lng: 8.6638
  },
  {
    stationCode: 'NDLS',
    name: 'New Delhi Junction',
    city: 'New Delhi',
    country: 'IN',
    baseTransferMinutes: 14,
    currentCrowdLevel: 'HIGH',
    crowdDataSource: 'FogPASS Corridor Feed',
    accessibilityNotes: 'Battery buggy & escalator access via Ajmeri Gate Platform 16',
    railwayAssistancePhone: '139 (RailMadad)',
    lat: 28.6429,
    lng: 77.2191
  },
  {
    stationCode: 'MTJ',
    name: 'Mathura Junction',
    city: 'Mathura',
    country: 'IN',
    baseTransferMinutes: 8,
    currentCrowdLevel: 'MODERATE',
    crowdDataSource: 'IRCTC Fog Telemetry',
    accessibilityNotes: 'Foot-over-bridge ramps & subway connecting Platforms 1–8',
    railwayAssistancePhone: '139 (RailMadad)',
    lat: 27.48,
    lng: 77.673
  },
  {
    stationCode: 'AGC',
    name: 'Agra Cantt Junction',
    city: 'Agra',
    country: 'IN',
    baseTransferMinutes: 9,
    currentCrowdLevel: 'MODERATE',
    crowdDataSource: 'IRCTC Fog Telemetry',
    accessibilityNotes: 'Foot-over-bridge ramps & dedicated elevator on Platforms 1–4',
    railwayAssistancePhone: '139 (RailMadad)',
    lat: 27.1578,
    lng: 77.9896
  },
  {
    stationCode: 'GWL',
    name: 'Gwalior Junction',
    city: 'Gwalior',
    country: 'IN',
    baseTransferMinutes: 9,
    currentCrowdLevel: 'MODERATE',
    crowdDataSource: 'North Central Rail Feed',
    accessibilityNotes: 'Battery buggy & main concourse ramp Platforms 1–4',
    railwayAssistancePhone: '139 (RailMadad)',
    lat: 26.2166,
    lng: 78.1824
  },
  {
    stationCode: 'VGLJ',
    name: 'Virangana Lakshmibai Jhansi',
    city: 'Jhansi',
    country: 'IN',
    baseTransferMinutes: 8,
    currentCrowdLevel: 'LOW',
    crowdDataSource: 'North Central Rail Feed',
    accessibilityNotes: 'Step-free subway & wheelchair escort desk at Platform 1',
    railwayAssistancePhone: '139 (RailMadad)',
    lat: 25.4484,
    lng: 78.5542
  },
  {
    stationCode: 'BINA',
    name: 'Bina Junction',
    city: 'Bina',
    country: 'IN',
    baseTransferMinutes: 8,
    currentCrowdLevel: 'LOW',
    crowdDataSource: 'West Central Rail Feed',
    accessibilityNotes: 'Step-free foot-over-bridge & escalators Platforms 1–6',
    railwayAssistancePhone: '139 (RailMadad)',
    lat: 24.1711,
    lng: 78.1833
  },
  {
    stationCode: 'BPL',
    name: 'Bhopal Junction',
    city: 'Bhopal',
    country: 'IN',
    baseTransferMinutes: 9,
    currentCrowdLevel: 'MODERATE',
    crowdDataSource: 'Station Smart Concourse',
    accessibilityNotes: 'Escalators & step-free bridge across Platforms 1–6',
    railwayAssistancePhone: '139 (RailMadad)',
    lat: 23.267,
    lng: 77.4133
  },
  {
    stationCode: 'RKMP',
    name: 'Rani Kamalapati (Habibganj)',
    city: 'Bhopal',
    country: 'IN',
    baseTransferMinutes: 7,
    currentCrowdLevel: 'LOW',
    crowdDataSource: 'Station Smart Concourse',
    accessibilityNotes: 'Modern airport-style skywalk concourse with full elevator access',
    railwayAssistancePhone: '139 (RailMadad)',
    lat: 23.2223,
    lng: 77.4397
  },
  {
    stationCode: 'CNB',
    name: 'Kanpur Central',
    city: 'Kanpur',
    country: 'IN',
    baseTransferMinutes: 13,
    currentCrowdLevel: 'HIGH',
    crowdDataSource: 'FogPASS Corridor Feed',
    accessibilityNotes: 'Escalators & wheelchair assistance at Cantt side concourse',
    railwayAssistancePhone: '139 (RailMadad)',
    lat: 26.4539,
    lng: 80.3511
  },
  {
    stationCode: 'LKO',
    name: 'Lucknow Charbagh NR',
    city: 'Lucknow',
    country: 'IN',
    baseTransferMinutes: 12,
    currentCrowdLevel: 'HIGH',
    crowdDataSource: 'Northern Rail Telemetry',
    accessibilityNotes: 'Lifts & subways linking Platforms 1–9',
    railwayAssistancePhone: '139 (RailMadad)',
    lat: 26.8317,
    lng: 80.9191
  },
  {
    stationCode: 'HWH',
    name: 'Howrah Junction',
    city: 'Kolkata',
    country: 'IN',
    baseTransferMinutes: 15,
    currentCrowdLevel: 'HIGH',
    crowdDataSource: 'Eastern Rail Concourse',
    accessibilityNotes: 'Wide level-access concourse uniting Platforms 1–23',
    railwayAssistancePhone: '139 (RailMadad)',
    lat: 22.5839,
    lng: 88.3426
  },
  {
    stationCode: 'CSMT',
    name: 'Mumbai CSMT',
    city: 'Mumbai',
    country: 'IN',
    baseTransferMinutes: 12,
    currentCrowdLevel: 'HIGH',
    crowdDataSource: 'Central Rail Feed',
    accessibilityNotes: 'Step-free heritage mainline concourse Platforms 8–18',
    railwayAssistancePhone: '139 (RailMadad)',
    lat: 18.9398,
    lng: 72.8355
  },
  {
    stationCode: 'SBC',
    name: 'KSR Bengaluru City',
    city: 'Bengaluru',
    country: 'IN',
    baseTransferMinutes: 10,
    currentCrowdLevel: 'MODERATE',
    crowdDataSource: 'SWR Station Telemetry',
    accessibilityNotes: 'Escalators, buggy & subway linking Platforms 1–10',
    railwayAssistancePhone: '139 (RailMadad)',
    lat: 12.9781,
    lng: 77.5696
  },
  {
    stationCode: 'MAS',
    name: 'MGR Chennai Central',
    city: 'Chennai',
    country: 'IN',
    baseTransferMinutes: 11,
    currentCrowdLevel: 'MODERATE',
    crowdDataSource: 'Southern Rail Feed',
    accessibilityNotes: 'Wide concourse ramps & lifts Platforms 1–12',
    railwayAssistancePhone: '139 (RailMadad)',
    lat: 13.0827,
    lng: 80.2755
  },
  {
    stationCode: 'ZRH',
    name: 'Zürich Hauptbahnhof',
    city: 'Zürich',
    country: 'CH',
    baseTransferMinutes: 9,
    currentCrowdLevel: 'MODERATE',
    crowdDataSource: 'SBB Sensor Grid',
    accessibilityNotes: 'Ramp & lift access across Halle & underground Löwenstrasse tracks',
    railwayAssistancePhone: '+41 800 007 102',
    lat: 47.3779,
    lng: 8.5403
  }
];

export const createInitialJourneys = (): Journey[] => [
  {
    journeyId: 'jrn_fogpass_in_02',
    title: 'New Delhi → Agra Cantt → Rani Kamalapati (Bhopal)',
    status: 'ACTIVE',
    monitoringEnabled: true,
    overallRiskLevel: 'YELLOW',
    emergencyOverride: {
      elderlyPassenger: true,
      travelingWithChildren: false,
      accessibilityRequired: true,
      additionalTransferMinutes: 2,
      notes: 'Winter dense fog corridor — wheelchair assistance requested at AGC'
    },
    legs: [
      {
        legId: 'leg_12002',
        sequence: 0,
        trainNumber: '12002',
        trainName: 'Bhopal Shatabdi Express',
        originStationCode: 'NDLS',
        originStationName: 'New Delhi Junction',
        destinationStationCode: 'AGC',
        destinationStationName: 'Agra Cantt Junction',
        scheduledDeparture: minutesFromNowIso(-30),
        scheduledArrival: minutesFromNowIso(90),
        departurePlatform: '1',
        arrivalPlatform: '2'
      },
      {
        legId: 'leg_12628',
        sequence: 1,
        trainNumber: '12628',
        trainName: 'Karnataka Superfast Express',
        originStationCode: 'AGC',
        originStationName: 'Agra Cantt Junction',
        destinationStationCode: 'RKMP',
        destinationStationName: 'Rani Kamalapati (Habibganj)',
        scheduledDeparture: minutesFromNowIso(114),
        scheduledArrival: minutesFromNowIso(365),
        departurePlatform: '4',
        arrivalPlatform: '1'
      }
    ]
  },
  {
    journeyId: 'jrn_euro_fog_01',
    title: 'London St Pancras → Brussels-Midi → Frankfurt Hbf',
    status: 'ACTIVE',
    monitoringEnabled: true,
    overallRiskLevel: 'GREEN',
    emergencyOverride: {
      elderlyPassenger: false,
      travelingWithChildren: false,
      accessibilityRequired: false,
      additionalTransferMinutes: 0,
      notes: ''
    },
    legs: [
      {
        legId: 'leg_est9114',
        sequence: 0,
        trainNumber: 'EST9114',
        trainName: 'Eurostar Continental',
        originStationCode: 'STP',
        originStationName: 'London St Pancras Int’l',
        destinationStationCode: 'BRU',
        destinationStationName: 'Brussels-Midi / Zuid',
        scheduledDeparture: minutesFromNowIso(-45),
        scheduledArrival: minutesFromNowIso(75),
        departurePlatform: '8',
        arrivalPlatform: '2'
      },
      {
        legId: 'leg_ice315',
        sequence: 1,
        trainNumber: 'ICE315',
        trainName: 'DB ICE International',
        originStationCode: 'BRU',
        originStationName: 'Brussels-Midi / Zuid',
        destinationStationCode: 'FRA',
        destinationStationName: 'Frankfurt (Main) Hbf',
        scheduledDeparture: minutesFromNowIso(99),
        scheduledArrival: minutesFromNowIso(270),
        departurePlatform: '6',
        arrivalPlatform: '14'
      }
    ]
  }
];

const CROWD_PENALTY: Record<CrowdLevel, number> = {
  LOW: 0,
  MODERATE: 2,
  HIGH: 4,
  SEVERE: 7,
  UNKNOWN: 3
};

const WALK_PENALTY: Record<UserPreferences['walkingSpeed'], number> = {
  FAST: -2,
  NORMAL: 0,
  SLOW: 3
};

const PRIORITY_MAP: Record<RiskLevel, number> = {
  GREEN: 0,
  YELLOW: 1,
  ORANGE: 2,
  RED: 3
};

export function computeJourneySnapshot(
  journey: Journey,
  stationsList: StationInfo[],
  prefs: UserPreferences,
  sim: DemoSimulationState,
  liveTrains: Record<string, TrainStatus> = {},
  liveRoutes: AlternativeRoute[] = []
): JourneySnapshot {
  const stationMap: Record<string, StationInfo> = {};
  for (const st of stationsList) {
    const ov = sim.stationOverrides[st.stationCode];
    stationMap[st.stationCode] = ov
      ? {
          ...st,
          currentCrowdLevel: ov.crowdLevel,
          baseTransferMinutes: ov.transferOverrideMinutes,
          crowdDataSource: 'Simulated Station Override'
        }
      : st;
  }

  const trainStatuses: Record<string, TrainStatus> = {};
  const nowMs = Date.now();

  journey.legs.forEach((leg, idx) => {
    const override = sim.trainOverrides[leg.trainNumber];
    const liveFeed = !sim.globalApiOutage ? liveTrains[leg.trainNumber] : undefined;
    // Default realistic baseline delay on 12002 so second journey starts informative
    const defaultDelay = leg.trainNumber === '12002' && !override && !liveFeed ? 8 : 0;
    const delayMinutes = override
      ? override.delayMinutes
      : liveFeed
      ? liveFeed.delayMinutes
      : defaultDelay;
    const cancelled = override?.cancelled ?? (liveFeed?.runningState === 'CANCELLED');
    const staleMin = override?.staleMinutesAgo ?? 0;

    const schedDepMs = new Date(leg.scheduledDeparture).getTime();
    const schedArrMs = new Date(leg.scheduledArrival).getTime();
    const useExact = Boolean(liveFeed?.useExactLiveTimes && !override);
    const estDepMs = useExact
      ? new Date(liveFeed!.estimatedDeparture).getTime()
      : schedDepMs + delayMinutes * 60_000;
    const estArrMs = useExact
      ? new Date(liveFeed!.estimatedArrival).getTime()
      : schedArrMs + delayMinutes * 60_000;

    let dataSource: TrainStatus['dataSource'] = 'LIVE';
    if (sim.globalApiOutage) dataSource = 'UNAVAILABLE';
    else if (override && (override.delayMinutes > 0 || override.cancelled || staleMin > 0)) {
      dataSource = staleMin > 10 ? 'ESTIMATED' : 'SIMULATED';
    } else if (liveFeed) {
      dataSource = delayMinutes > 0 ? 'DELAYED' : 'LIVE';
    } else if (delayMinutes > 0) {
      dataSource = 'DELAYED';
    }

    const totalMs = Math.max(1, schedArrMs - schedDepMs);
    const elapsedMs = Math.max(0, Math.min(totalMs, nowMs - schedDepMs));
    const progressPercent =
      liveFeed?.progressPercent ?? (Math.round((elapsedMs / totalMs) * 100) || (idx === 0 ? 48 : 12));

    trainStatuses[leg.trainNumber] = {
      trainNumber: leg.trainNumber,
      runningState: sim.globalApiOutage
        ? 'UNAVAILABLE'
        : cancelled
        ? 'CANCELLED'
        : delayMinutes > 0
        ? 'DELAYED'
        : 'ON_TIME',
      delayMinutes,
      estimatedDeparture: new Date(estDepMs).toISOString(),
      estimatedArrival: new Date(estArrMs).toISOString(),
      dataSource,
      lastUpdatedAt:
        liveFeed && !override
          ? liveFeed.lastUpdatedAt
          : new Date(nowMs - staleMin * 60_000).toISOString(),
      progressPercent: Math.max(10, Math.min(92, progressPercent)),
      liveMeta: liveFeed?.liveMeta
    };
  });

  const riskAssessments: RiskAssessment[] = [];
  let maxRisk: RiskLevel = 'GREEN';

  for (let i = 0; i < journey.legs.length - 1; i++) {
    const inbound: TrainLeg = journey.legs[i];
    const outbound: TrainLeg = journey.legs[i + 1];
    const inStatus = trainStatuses[inbound.trainNumber];
    const outStatus = trainStatuses[outbound.trainNumber];
    const st: StationInfo = stationMap[inbound.destinationStationCode] ?? {
      stationCode: inbound.destinationStationCode,
      name: inbound.destinationStationName || inbound.destinationStationCode,
      city: inbound.destinationStationName || inbound.destinationStationCode,
      country: 'IN',
      baseTransferMinutes: 10,
      currentCrowdLevel: 'MODERATE',
      crowdDataSource: 'Estimated Indian Railways Hub',
      accessibilityNotes: 'Check station concourse ramps & lifts at interchange',
      railwayAssistancePhone: '139 (RailMadad)',
      lat: 25.0,
      lng: 78.0
    };

    const inboundArrMs = new Date(inStatus.estimatedArrival).getTime();
    const outboundDepMs = new Date(outStatus.estimatedDeparture).getTime();
    const availableConnectionMinutes = Math.round((outboundDepMs - inboundArrMs) / 60_000);

    const baseWalk = inbound.manualTransferOverrideMinutes ?? st.baseTransferMinutes;
    const crowdAdj = CROWD_PENALTY[st.currentCrowdLevel] ?? 2;
    const walkPaceAdj = WALK_PENALTY[prefs.walkingSpeed] ?? 0;

    const emerg = journey.emergencyOverride;
    const emergAdj =
      (emerg.elderlyPassenger ? 3 : 0) +
      (emerg.travelingWithChildren ? 2 : 0) +
      (emerg.accessibilityRequired ? 3 : 0) +
      (emerg.additionalTransferMinutes || 0);

    const requiredTransferMinutes = Math.max(3, baseWalk + crowdAdj + walkPaceAdj + emergAdj);
    const safetyBufferMinutes = prefs.safetyBufferMinutes;
    const remainingBufferMinutes =
      availableConnectionMinutes - requiredTransferMinutes - safetyBufferMinutes;

    const staleIn = Math.max(
      0,
      Math.round((nowMs - new Date(inStatus.lastUpdatedAt).getTime()) / 60_000)
    );
    const uncertaintyMinutes = sim.globalApiOutage
      ? 12
      : Math.min(14, 2 + Math.round(staleIn / 5) + (inStatus.delayMinutes > 10 ? 2 : 0));

    let confidenceLevel: ConfidenceLevel = 'HIGH';
    if (sim.globalApiOutage || staleIn >= 25) confidenceLevel = 'UNCERTAIN';
    else if (staleIn >= 12) confidenceLevel = 'LOW';
    else if (staleIn >= 5 || inStatus.delayMinutes > 15) confidenceLevel = 'MEDIUM';

    let riskLevel: RiskLevel = 'GREEN';
    if (inStatus.runningState === 'CANCELLED' || outStatus.runningState === 'CANCELLED') {
      riskLevel = 'RED';
    } else if (remainingBufferMinutes >= 4) {
      riskLevel = 'GREEN';
    } else if (remainingBufferMinutes >= 0) {
      riskLevel = 'YELLOW';
    } else if (remainingBufferMinutes >= -5) {
      riskLevel = 'ORANGE';
    } else {
      riskLevel = 'RED';
    }

    if (PRIORITY_MAP[riskLevel] > PRIORITY_MAP[maxRisk]) {
      maxRisk = riskLevel;
    }

    const missProbability =
      inStatus.runningState === 'CANCELLED' || outStatus.runningState === 'CANCELLED'
        ? 99
        : Math.max(
            2,
            Math.min(
              98,
              Math.round(50 - remainingBufferMinutes * 4.8 + (inStatus.delayMinutes > 0 ? 6 : 0))
            )
          );

    const factors: RiskFactor[] = [
      {
        key: 'base_walk',
        label: `Interchange Baseline Walk (${st.stationCode})`,
        description: `Platform ${inbound.arrivalPlatform || 'TBD'} → Platform ${
          outbound.departurePlatform || 'TBD'
        } concourse transit`,
        minutesImpact: baseWalk
      },
      {
        key: 'crowd_density',
        label: `Station Crowd Density (${st.currentCrowdLevel})`,
        description: `Source: ${st.crowdDataSource}`,
        minutesImpact: crowdAdj
      },
      {
        key: 'walking_pace',
        label: `Passenger Pace (${prefs.walkingSpeed})`,
        description: 'Personalized mobility adjustment',
        minutesImpact: walkPaceAdj
      }
    ];

    if (emergAdj > 0) {
      factors.push({
        key: 'emergency_accessibility',
        label: 'Emergency & Accessibility Buffer',
        description: 'Lift routing, elderly/child assistance & extra margin',
        minutesImpact: emergAdj
      });
    }

    factors.push({
      key: 'safety_buffer',
      label: 'Configured Hysteresis Safety Buffer',
      description: 'Prevents premature false-safe transitions in dense fog',
      minutesImpact: safetyBufferMinutes
    });

    const explanation =
      inStatus.runningState === 'CANCELLED'
        ? `${inbound.trainNumber} is CANCELLED. Connection to ${outbound.trainNumber} at ${st.name} cannot be met — immediate recovery routing active.`
        : outStatus.runningState === 'CANCELLED'
        ? `Connecting train ${outbound.trainNumber} at ${st.name} is CANCELLED. Recovery alternatives generated.`
        : riskLevel === 'GREEN'
        ? `Healthy ${availableConnectionMinutes}m transfer window at ${st.name} leaves +${remainingBufferMinutes}m spare safety margin.`
        : riskLevel === 'YELLOW'
        ? `Inbound ${inbound.trainNumber} (+${inStatus.delayMinutes}m) tightens transfer at ${st.name} to ${availableConnectionMinutes}m (${remainingBufferMinutes}m spare buffer).`
        : riskLevel === 'ORANGE'
        ? `High risk at ${st.name}: ${availableConnectionMinutes}m available vs ${requiredTransferMinutes}m walk + ${safetyBufferMinutes}m safety buffer (${remainingBufferMinutes}m).`
        : `Connection ${inbound.trainNumber} → ${outbound.trainNumber} at ${st.name} is likely missed (${remainingBufferMinutes}m deficit). Smart recovery recommended.`;

    riskAssessments.push({
      assessmentId: `risk_${journey.journeyId}_${i}`,
      connectionIndex: i,
      fromTrainNumber: inbound.trainNumber,
      toTrainNumber: outbound.trainNumber,
      interchangeStationCode: st.stationCode,
      interchangeStationName: st.name,
      availableConnectionMinutes,
      requiredTransferMinutes,
      safetyBufferMinutes,
      remainingBufferMinutes,
      riskLevel,
      confidenceLevel,
      missProbability,
      uncertaintyMinutes,
      cascadeAffected: i > 0 && riskAssessments[i - 1]?.riskLevel !== 'GREEN',
      explanation,
      factors,
      calculationTimestamp: new Date(nowMs).toISOString(),
      inputDataTimestamps: {
        fromTrainUpdatedAt: inStatus.lastUpdatedAt,
        toTrainUpdatedAt: outStatus.lastUpdatedAt
      }
    });
  }

  const syntheticRoutes: AlternativeRoute[] =
    maxRisk !== 'GREEN' ? buildAlternativeRoutes(journey) : [];
  const alternativeRoutes: AlternativeRoute[] =
    liveRoutes.length > 0 ? [...liveRoutes, ...syntheticRoutes] : syntheticRoutes;

  return {
    journey: {
      ...journey,
      overallRiskLevel: maxRisk
    },
    trainStatuses,
    riskAssessments,
    alternativeRoutes,
    stations: stationMap,
    syncedAt: new Date(nowMs).toISOString()
  };
}

function buildAlternativeRoutes(journey: Journey): AlternativeRoute[] {
  const firstLeg = journey.legs[0];
  const lastLeg = journey.legs[journey.legs.length - 1];
  const isIndiaCorridor =
    firstLeg.originStationCode === 'NDLS' ||
    lastLeg.destinationStationCode === 'BPL' ||
    lastLeg.destinationStationCode === 'RKMP';

  if (isIndiaCorridor) {
    return [
      {
        routeId: `alt_${journey.journeyId}_1`,
        isRecommended: true,
        recommendationScore: 95,
        recommendationReason:
          'Fastest FogPASS-verified recovery via Vande Bharat / Shatabdi corridor with step-free platform transfer at VGLJ.',
        departureTime: minutesFromNowIso(105),
        expectedArrival: minutesFromNowIso(340),
        totalDurationMinutes: 235,
        additionalWaitMinutes: 15,
        transferCount: 1,
        interchangeStations: ['VGLJ'],
        dataSource: 'LIVE',
        accessibilityCompliant: true,
        legs: [
          {
            ...firstLeg,
            legId: `${firstLeg.legId}_rec1`,
            trainNumber: '20172',
            trainName: 'Rani Kamalapati Vande Bharat',
            destinationStationCode: 'VGLJ',
            destinationStationName: 'Virangana Lakshmibai Jhansi',
            scheduledDeparture: minutesFromNowIso(105),
            scheduledArrival: minutesFromNowIso(235),
            departurePlatform: '2',
            arrivalPlatform: '1'
          },
          {
            ...lastLeg,
            legId: `${lastLeg.legId}_rec2`,
            trainNumber: '12002R',
            trainName: 'Shatabdi Express Link',
            originStationCode: 'VGLJ',
            originStationName: 'Virangana Lakshmibai Jhansi',
            scheduledDeparture: minutesFromNowIso(255),
            scheduledArrival: minutesFromNowIso(340),
            departurePlatform: '1',
            arrivalPlatform: '3'
          }
        ]
      },
      {
        routeId: `alt_${journey.journeyId}_2`,
        isRecommended: false,
        recommendationScore: 84,
        recommendationReason:
          'Direct single-seat sleeper express backup requiring zero interchange transfers in low-visibility conditions.',
        departureTime: minutesFromNowIso(140),
        expectedArrival: minutesFromNowIso(415),
        totalDurationMinutes: 275,
        additionalWaitMinutes: 50,
        transferCount: 0,
        interchangeStations: [],
        dataSource: 'ESTIMATED',
        accessibilityCompliant: true,
        legs: [
          {
            legId: `direct_${journey.journeyId}`,
            sequence: 0,
            trainNumber: '12156',
            trainName: 'Shaan-e-Bhopal SF Express',
            originStationCode: firstLeg.originStationCode,
            originStationName: firstLeg.originStationName,
            destinationStationCode: lastLeg.destinationStationCode,
            destinationStationName: lastLeg.destinationStationName,
            scheduledDeparture: minutesFromNowIso(140),
            scheduledArrival: minutesFromNowIso(415),
            departurePlatform: '6',
            arrivalPlatform: '1'
          }
        ]
      }
    ];
  }

  return [
    {
      routeId: `alt_${journey.journeyId}_1`,
      isRecommended: true,
      recommendationScore: 94,
      recommendationReason:
        'Next guaranteed ICE connection at Brussels-Midi with 28-minute step-free buffer and confirmed platform assignment.',
      departureTime: minutesFromNowIso(128),
      expectedArrival: minutesFromNowIso(298),
      totalDurationMinutes: 170,
      additionalWaitMinutes: 29,
      transferCount: 1,
      interchangeStations: ['BRU'],
      dataSource: 'LIVE',
      accessibilityCompliant: true,
      legs: [
        firstLeg,
        {
          ...lastLeg,
          legId: `${lastLeg.legId}_rec_ice317`,
          trainNumber: 'ICE317',
          trainName: 'DB ICE 3neo Express',
          scheduledDeparture: minutesFromNowIso(128),
          scheduledArrival: minutesFromNowIso(298),
          departurePlatform: '5',
          arrivalPlatform: '16'
        }
      ]
    },
    {
      routeId: `alt_${journey.journeyId}_2`,
      isRecommended: false,
      recommendationScore: 81,
      recommendationReason:
        'Thalys / Eurostar Red + ICE via Cologne corridor with generous 35m interchange protection.',
      departureTime: minutesFromNowIso(155),
      expectedArrival: minutesFromNowIso(342),
      totalDurationMinutes: 187,
      additionalWaitMinutes: 56,
      transferCount: 1,
      interchangeStations: ['BRU'],
      dataSource: 'ESTIMATED',
      accessibilityCompliant: true,
      legs: [
        firstLeg,
        {
          ...lastLeg,
          legId: `${lastLeg.legId}_rec_est9441`,
          trainNumber: 'EST9441',
          trainName: 'Eurostar Red + ICE Link',
          scheduledDeparture: minutesFromNowIso(155),
          scheduledArrival: minutesFromNowIso(342),
          departurePlatform: '4',
          arrivalPlatform: '9'
        }
      ]
    }
  ];
}
