import {
  AlternativeRouteLeg,
  AlternativeRouteOption,
  ConnectionRiskAssessment,
  Journey,
  StationInfo,
  UserPreferences,
} from '@fogmode/shared';
import { calculatePlatformTransferTime } from '../transfer-engine/transferCalculator.js';

export interface RouteSearchQuery {
  journey: Journey;
  atRiskAssessment?: ConnectionRiskAssessment;
  earliestAvailableDepartureIso: string;
  interchangeStationCode: string;
  finalDestinationCode: string;
  originalScheduledArrivalIso: string;
  stations: Record<string, StationInfo>;
  preferences: UserPreferences;
}

export interface RouteDataProvider {
  readonly providerName: string;
  findCandidateRoutes(query: RouteSearchQuery): Promise<AlternativeRouteOption[]>;
}

function addMinutes(iso: string, mins: number): string {
  return new Date(new Date(iso).getTime() + mins * 60000).toISOString();
}

function diffMinutes(startIso: string, endIso: string): number {
  return Math.round((new Date(endIso).getTime() - new Date(startIso).getTime()) / 60000);
}

interface DemoCorridorTemplate {
  from: string;
  to: string;
  options: Array<{
    codeSuffix: string;
    interchanges: string[];
    legs: Array<{
      trainNumber: string;
      trainName: string;
      from: string;
      fromName: string;
      to: string;
      toName: string;
      offsetDepMins: number;
      durationMins: number;
      platform: string;
      delayMins: number;
    }>;
  }>;
}

const DEMO_CORRIDORS: DemoCorridorTemplate[] = [
  // European High-Speed Corridor: BRU -> FRA (via CGN or direct ICE)
  {
    from: 'BRU',
    to: 'FRA',
    options: [
      {
        codeSuffix: 'direct-ice',
        interchanges: [],
        legs: [
          {
            trainNumber: 'ICE17',
            trainName: 'ICE International Direct',
            from: 'BRU',
            fromName: 'Brussels-Midi',
            to: 'FRA',
            toName: 'Frankfurt Hbf',
            offsetDepMins: 22,
            durationMins: 175,
            platform: '5',
            delayMins: 0,
          },
        ],
      },
      {
        codeSuffix: 'via-liege-cgn',
        interchanges: ['CGN'],
        legs: [
          {
            trainNumber: 'THA9435',
            trainName: 'Eurostar Red',
            from: 'BRU',
            fromName: 'Brussels-Midi',
            to: 'CGN',
            toName: 'Cologne Hbf',
            offsetDepMins: 18,
            durationMins: 108,
            platform: '4',
            delayMins: 2,
          },
          {
            trainNumber: 'ICE525',
            trainName: 'ICE Sprinter',
            from: 'CGN',
            fromName: 'Cologne Hbf',
            to: 'FRA',
            toName: 'Frankfurt Hbf',
            offsetDepMins: 146,
            durationMins: 62,
            platform: '6',
            delayMins: 0,
          },
        ],
      },
      {
        codeSuffix: 'later-ice',
        interchanges: ['CGN'],
        legs: [
          {
            trainNumber: 'ICE317',
            trainName: 'ICE Express',
            from: 'BRU',
            fromName: 'Brussels-Midi',
            to: 'CGN',
            toName: 'Cologne Hbf',
            offsetDepMins: 48,
            durationMins: 112,
            platform: '3',
            delayMins: 0,
          },
          {
            trainNumber: 'ICE621',
            trainName: 'ICE Rhine Valley',
            from: 'CGN',
            fromName: 'Cologne Hbf',
            to: 'FRA',
            toName: 'Frankfurt Hbf',
            offsetDepMins: 182,
            durationMins: 68,
            platform: '7',
            delayMins: 0,
          },
        ],
      },
    ],
  },
  // Indian Rail Corridor: AGC / NDLS -> BPL
  {
    from: 'AGC',
    to: 'BPL',
    options: [
      {
        codeSuffix: 'vande-direct',
        interchanges: [],
        legs: [
          {
            trainNumber: '20172',
            trainName: 'Vande Bharat Express',
            from: 'AGC',
            fromName: 'Agra Cantt',
            to: 'BPL',
            toName: 'Rani Kamalapati (Bhopal)',
            offsetDepMins: 24,
            durationMins: 290,
            platform: '2',
            delayMins: 0,
          },
        ],
      },
      {
        codeSuffix: 'via-vglj',
        interchanges: ['VGLJ'],
        legs: [
          {
            trainNumber: '12050',
            trainName: 'Gatimaan Express',
            from: 'AGC',
            fromName: 'Agra Cantt',
            to: 'VGLJ',
            toName: 'Virangana Lakshmibai Jhansi',
            offsetDepMins: 20,
            durationMins: 135,
            platform: '1',
            delayMins: 0,
          },
          {
            trainNumber: '12156',
            trainName: 'Bhopal Superfast',
            from: 'VGLJ',
            fromName: 'Virangana Lakshmibai Jhansi',
            to: 'BPL',
            toName: 'Rani Kamalapati (Bhopal)',
            offsetDepMins: 178,
            durationMins: 185,
            platform: '4',
            delayMins: 0,
          },
        ],
      },
    ],
  },
  // US Northeast Corridor: NYP -> WAS
  {
    from: 'NYP',
    to: 'WAS',
    options: [
      {
        codeSuffix: 'acela-direct',
        interchanges: [],
        legs: [
          {
            trainNumber: 'AE2158',
            trainName: 'Acela Express',
            from: 'NYP',
            fromName: 'New York Penn',
            to: 'WAS',
            toName: 'Washington Union',
            offsetDepMins: 25,
            durationMins: 168,
            platform: '9',
            delayMins: 0,
          },
        ],
      },
      {
        codeSuffix: 'via-phl',
        interchanges: ['PHL'],
        legs: [
          {
            trainNumber: 'NE178',
            trainName: 'Northeast Regional',
            from: 'NYP',
            fromName: 'New York Penn',
            to: 'PHL',
            toName: 'Philadelphia 30th St',
            offsetDepMins: 18,
            durationMins: 82,
            platform: '7',
            delayMins: 0,
          },
          {
            trainNumber: 'AE2160',
            trainName: 'Acela Corridor',
            from: 'PHL',
            fromName: 'Philadelphia 30th St',
            to: 'WAS',
            toName: 'Washington Union',
            offsetDepMins: 124,
            durationMins: 96,
            platform: '3',
            delayMins: 0,
          },
        ],
      },
    ],
  },
];

export class DemoRouteDataProvider implements RouteDataProvider {
  readonly providerName = 'demo-route-recovery-provider';

  // Allows tests to simulate "no alternative route available"
  private blockedDestinations = new Set<string>();

  setDestinationBlocked(stationCode: string, blocked: boolean): void {
    if (blocked) {
      this.blockedDestinations.add(stationCode);
    } else {
      this.blockedDestinations.delete(stationCode);
    }
  }

  async findCandidateRoutes(query: RouteSearchQuery): Promise<AlternativeRouteOption[]> {
    if (this.blockedDestinations.has(query.finalDestinationCode)) {
      return [];
    }

    const template = DEMO_CORRIDORS.find(
      (c) => c.from === query.interchangeStationCode && c.to === query.finalDestinationCode
    );

    const baseTime = query.earliestAvailableDepartureIso;
    const transferEval = calculatePlatformTransferTime({
      station: query.stations[query.interchangeStationCode],
      walkingSpeed: query.preferences.walkingSpeed,
      emergencyRequirements: query.journey.emergencyOverride ?? query.preferences.emergencyRequirements,
    });
    const minSafeOffset = Math.ceil(transferEval.totalTransferMinutes + 4);

    if (!template) {
      // Dynamic fallback generator for arbitrary user-created station pairs
      // ONLY if stations aren't blocked; clearly tagged SIMULATED.
      if (query.interchangeStationCode === 'NOALT' || query.finalDestinationCode === 'NOALT') {
        return [];
      }

      const originName =
        query.stations[query.interchangeStationCode]?.name ?? query.interchangeStationCode;
      const destName =
        query.stations[query.finalDestinationCode]?.name ?? query.finalDestinationCode;

      const dep1 = addMinutes(baseTime, Math.max(minSafeOffset, 22));
      const arr1 = addMinutes(dep1, 145);
      const dep2 = addMinutes(baseTime, Math.max(minSafeOffset + 25, 48));
      const arr2 = addMinutes(dep2, 165);

      return [
        buildRouteOption({
          routeId: `alt_${query.journey.journeyId}_sim1`,
          query,
          interchangeStations: [],
          legs: [
            {
              trainNumber: 'FM901',
              trainName: 'Recovery Direct Express (Demo)',
              originStationCode: query.interchangeStationCode,
              originStationName: originName,
              destinationStationCode: query.finalDestinationCode,
              destinationStationName: destName,
              scheduledDeparture: dep1,
              scheduledArrival: arr1,
              platform: '3',
              estimatedDelayMinutes: 0,
              dataSource: 'SIMULATED',
            },
          ],
          minBuffer: Math.max(8, diffMinutes(baseTime, dep1) - transferEval.totalTransferMinutes),
          accessibilityCompatible: true,
        }),
        buildRouteOption({
          routeId: `alt_${query.journey.journeyId}_sim2`,
          query,
          interchangeStations: [],
          legs: [
            {
              trainNumber: 'FM905',
              trainName: 'Secondary Intercity Service (Demo)',
              originStationCode: query.interchangeStationCode,
              originStationName: originName,
              destinationStationCode: query.finalDestinationCode,
              destinationStationName: destName,
              scheduledDeparture: dep2,
              scheduledArrival: arr2,
              platform: '5',
              estimatedDelayMinutes: 0,
              dataSource: 'SIMULATED',
            },
          ],
          minBuffer: Math.max(12, diffMinutes(baseTime, dep2) - transferEval.totalTransferMinutes),
          accessibilityCompatible: true,
        }),
      ];
    }

    const options: AlternativeRouteOption[] = [];
    for (const opt of template.options) {
      const firstOffset = Math.max(opt.legs[0].offsetDepMins, minSafeOffset);
      const shift = firstOffset - opt.legs[0].offsetDepMins;

      const legs: AlternativeRouteLeg[] = opt.legs.map((l) => {
        const dep = addMinutes(baseTime, l.offsetDepMins + shift);
        const arr = addMinutes(dep, l.durationMins);
        return {
          trainNumber: l.trainNumber,
          trainName: l.trainName,
          originStationCode: l.from,
          originStationName: l.fromName,
          destinationStationCode: l.to,
          destinationStationName: l.toName,
          scheduledDeparture: dep,
          scheduledArrival: arr,
          platform: l.platform,
          estimatedDelayMinutes: l.delayMins,
          dataSource: 'SIMULATED',
        };
      });

      let minTransferBuffer = diffMinutes(baseTime, legs[0].scheduledDeparture) - transferEval.totalTransferMinutes;
      for (let i = 0; i < legs.length - 1; i++) {
        const gap = diffMinutes(legs[i].scheduledArrival, legs[i + 1].scheduledDeparture);
        minTransferBuffer = Math.min(minTransferBuffer, gap - 10);
      }

      const accessibilityOk = !(
        (query.journey.emergencyOverride ?? query.preferences.emergencyRequirements).accessibilityRequired &&
        opt.interchanges.some((code) => query.stations[code] && !query.stations[code].hasLifts)
      );

      options.push(
        buildRouteOption({
          routeId: `alt_${query.journey.journeyId}_${opt.codeSuffix}`,
          query,
          interchangeStations: opt.interchanges,
          legs,
          minBuffer: Math.round(minTransferBuffer * 10) / 10,
          accessibilityCompatible: accessibilityOk,
        })
      );
    }

    return options;
  }
}

function buildRouteOption(params: {
  routeId: string;
  query: RouteSearchQuery;
  interchangeStations: string[];
  legs: AlternativeRouteLeg[];
  minBuffer: number;
  accessibilityCompatible: boolean;
}): AlternativeRouteOption {
  const departureTime = params.legs[0].scheduledDeparture;
  const expectedArrival = params.legs[params.legs.length - 1].scheduledArrival;
  const totalDurationMinutes = Math.max(1, diffMinutes(departureTime, expectedArrival));
  const additionalWaitMinutes = Math.max(0, diffMinutes(params.query.earliestAvailableDepartureIso, departureTime));
  const transferCount = Math.max(0, params.legs.length - 1);

  // Score: faster arrival + fewer transfers + healthy buffer + accessibility
  const arrivalSlip = Math.max(0, diffMinutes(params.query.originalScheduledArrivalIso, expectedArrival));
  let score = 96;
  score -= Math.min(40, Math.round(arrivalSlip * 0.25));
  score -= transferCount * 10;
  score -= Math.min(15, Math.round(additionalWaitMinutes * 0.2));
  if (params.minBuffer < 4) score -= 18;
  if (!params.accessibilityCompatible) score -= 30;
  score = Math.max(15, Math.min(99, score));

  const reasons: string[] = [];
  if (transferCount === 0) reasons.push('direct connection with zero additional transfers');
  else reasons.push(`${transferCount} controlled transfer via ${params.interchangeStations.join(', ')}`);
  if (params.minBuffer >= 6) reasons.push(`comfortable +${params.minBuffer}m safety margin`);
  if (params.accessibilityCompatible) reasons.push('step-free / accessibility compatible');
  reasons.push(`reaches ${params.query.finalDestinationCode} with +${arrivalSlip}m delta vs original plan`);

  return {
    routeId: params.routeId,
    journeyId: params.query.journey.journeyId,
    interchangeStations: params.interchangeStations,
    legs: params.legs,
    departureTime,
    expectedArrival,
    totalDurationMinutes,
    additionalWaitMinutes,
    transferCount,
    minimumTransferBufferMinutes: params.minBuffer,
    accessibilityCompatible: params.accessibilityCompatible,
    recommendationScore: score,
    isRecommended: false,
    recommendationReason: `Recommended due to ${reasons.join(', ')}.`,
    dataSource: 'SIMULATED',
  };
}

export class SmartRouteFinder {
  constructor(private readonly provider: RouteDataProvider) {}

  async findRecoveryRoutes(query: RouteSearchQuery): Promise<{
    routes: AlternativeRouteOption[];
    message: string;
  }> {
    const candidates = await this.provider.findCandidateRoutes(query);
    if (candidates.length === 0) {
      return {
        routes: [],
        message: `No verified alternative trains currently available from ${query.interchangeStationCode} to ${query.finalDestinationCode}. Contact station assistance or monitor for schedule updates.`,
      };
    }

    const sorted = [...candidates].sort((a, b) => b.recommendationScore - a.recommendationScore);
    sorted[0] = { ...sorted[0], isRecommended: true };

    return {
      routes: sorted,
      message: `Found ${sorted.length} recovery option(s) from ${query.interchangeStationCode} to ${query.finalDestinationCode} (provider: ${this.provider.providerName}).`,
    };
  }
}
