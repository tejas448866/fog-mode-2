import crypto from 'node:crypto';
import {
  DEFAULT_USER_PREFERENCES,
  Journey,
  StationInfo,
} from '@fogmode/shared';
import { FogModeRepository, StoredUserRecord } from './repository.js';

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(password, salt, 64);
  return keyBuf.length === derived.length && crypto.timingSafeEqual(keyBuf, derived);
}

export const SEED_STATIONS: StationInfo[] = [
  {
    stationCode: 'STP',
    name: 'London St Pancras International',
    city: 'London',
    lat: 51.5319,
    lng: -0.1263,
    complexityScore: 1.55,
    baseTransferMinutes: 8,
    defaultWalkingMeters: 310,
    hasLifts: true,
    accessibilityNotes: 'Step-free lifts to Eurostar & domestic platforms.',
    railwayAssistancePhone: '+44 3457 11 41 41',
    peakHours: [{ startHour: 7, endHour: 10 }, { startHour: 16, endHour: 19 }],
    currentCrowdLevel: 'MODERATE',
    crowdDataSource: 'SIMULATED',
    crowdUpdatedAt: new Date().toISOString(),
    indoorMapReady: true,
    platforms: [
      { platformNumber: '5', zone: 'Eurostar', hasElevator: true, hasEscalator: true, stairsRequired: false, distanceToConcourseMeters: 140 },
      { platformNumber: '9', zone: 'International', hasElevator: true, hasEscalator: true, stairsRequired: false, distanceToConcourseMeters: 165 },
    ],
  },
  {
    stationCode: 'BRU',
    name: 'Brussels-Midi / Zuid',
    city: 'Brussels',
    lat: 50.8357,
    lng: 4.3366,
    complexityScore: 1.45,
    baseTransferMinutes: 7,
    defaultWalkingMeters: 280,
    hasLifts: true,
    accessibilityNotes: 'Lifts available along main underpass corridor; request ramp 20m prior.',
    railwayAssistancePhone: '+32 2 528 28 28',
    peakHours: [{ startHour: 7, endHour: 9 }, { startHour: 16, endHour: 19 }],
    currentCrowdLevel: 'MODERATE',
    crowdDataSource: 'SIMULATED',
    crowdUpdatedAt: new Date().toISOString(),
    indoorMapReady: true,
    platforms: [
      { platformNumber: '1', zone: 'Channel Terminal', hasElevator: true, hasEscalator: true, stairsRequired: true, distanceToConcourseMeters: 160 },
      { platformNumber: '4', zone: 'Main Hall', hasElevator: true, hasEscalator: true, stairsRequired: false, distanceToConcourseMeters: 110 },
      { platformNumber: '5', zone: 'Main Hall', hasElevator: true, hasEscalator: true, stairsRequired: false, distanceToConcourseMeters: 120 },
      { platformNumber: '6', zone: 'East Concourse', hasElevator: true, hasEscalator: false, stairsRequired: true, distanceToConcourseMeters: 185 },
    ],
  },
  {
    stationCode: 'CGN',
    name: 'Cologne Hbf (Köln)',
    city: 'Cologne',
    lat: 50.9432,
    lng: 6.9589,
    complexityScore: 1.38,
    baseTransferMinutes: 6,
    defaultWalkingMeters: 230,
    hasLifts: true,
    accessibilityNotes: 'Elevators on platforms 1-11 connecting central B-passage.',
    railwayAssistancePhone: '+49 30 65212888',
    peakHours: [{ startHour: 7, endHour: 10 }, { startHour: 16, endHour: 19 }],
    currentCrowdLevel: 'HIGH',
    crowdDataSource: 'SIMULATED',
    crowdUpdatedAt: new Date().toISOString(),
    indoorMapReady: true,
    platforms: [
      { platformNumber: '3', zone: 'Central', hasElevator: true, hasEscalator: true, stairsRequired: false, distanceToConcourseMeters: 95 },
      { platformNumber: '4', zone: 'Central', hasElevator: true, hasEscalator: true, stairsRequired: false, distanceToConcourseMeters: 105 },
      { platformNumber: '6', zone: 'South', hasElevator: true, hasEscalator: true, stairsRequired: true, distanceToConcourseMeters: 145 },
      { platformNumber: '7', zone: 'South', hasElevator: true, hasEscalator: false, stairsRequired: true, distanceToConcourseMeters: 155 },
    ],
  },
  {
    stationCode: 'FRA',
    name: 'Frankfurt (Main) Hbf',
    city: 'Frankfurt',
    lat: 50.1071,
    lng: 8.6638,
    complexityScore: 1.65,
    baseTransferMinutes: 9,
    defaultWalkingMeters: 340,
    hasLifts: true,
    accessibilityNotes: 'Terminus head-concourse provides step-free access to all 24 tracks.',
    railwayAssistancePhone: '+49 30 65212888',
    peakHours: [{ startHour: 7, endHour: 10 }, { startHour: 16, endHour: 20 }],
    currentCrowdLevel: 'MODERATE',
    crowdDataSource: 'SIMULATED',
    crowdUpdatedAt: new Date().toISOString(),
    indoorMapReady: true,
    platforms: [
      { platformNumber: '7', zone: 'Main Shed', hasElevator: true, hasEscalator: true, stairsRequired: false, distanceToConcourseMeters: 140 },
      { platformNumber: '12', zone: 'Main Shed', hasElevator: true, hasEscalator: true, stairsRequired: false, distanceToConcourseMeters: 180 },
    ],
  },
  {
    stationCode: 'BOS',
    name: 'Boston South Station',
    city: 'Boston',
    lat: 42.3519,
    lng: -71.0552,
    complexityScore: 1.25,
    baseTransferMinutes: 5,
    defaultWalkingMeters: 190,
    hasLifts: true,
    accessibilityNotes: 'Level boarding on Acela/Northeast Regional tracks.',
    railwayAssistancePhone: '+1 800 872 7245',
    peakHours: [{ startHour: 7, endHour: 9 }, { startHour: 16, endHour: 18 }],
    currentCrowdLevel: 'LOW',
    crowdDataSource: 'SIMULATED',
    crowdUpdatedAt: new Date().toISOString(),
    indoorMapReady: true,
    platforms: [
      { platformNumber: '3', zone: 'Track 1-6', hasElevator: true, hasEscalator: true, stairsRequired: false, distanceToConcourseMeters: 90 },
    ],
  },
  {
    stationCode: 'NYP',
    name: 'New York Penn Station',
    city: 'New York',
    lat: 40.7506,
    lng: -73.9935,
    complexityScore: 1.85,
    baseTransferMinutes: 10,
    defaultWalkingMeters: 360,
    hasLifts: true,
    accessibilityNotes: 'Moynihan Train Hall elevators connect West End Concourse to Tracks 5-16.',
    railwayAssistancePhone: '+1 800 872 7245',
    peakHours: [{ startHour: 7, endHour: 10 }, { startHour: 16, endHour: 20 }],
    currentCrowdLevel: 'HIGH',
    crowdDataSource: 'SIMULATED',
    crowdUpdatedAt: new Date().toISOString(),
    indoorMapReady: true,
    platforms: [
      { platformNumber: '4', zone: 'North Concourse', hasElevator: true, hasEscalator: true, stairsRequired: true, distanceToConcourseMeters: 150 },
      { platformNumber: '9', zone: 'Moynihan Hall', hasElevator: true, hasEscalator: true, stairsRequired: false, distanceToConcourseMeters: 185 },
      { platformNumber: '14', zone: 'East Concourse', hasElevator: true, hasEscalator: true, stairsRequired: true, distanceToConcourseMeters: 210 },
    ],
  },
  {
    stationCode: 'PHL',
    name: 'Philadelphia 30th Street',
    city: 'Philadelphia',
    lat: 39.9566,
    lng: -75.1819,
    complexityScore: 1.3,
    baseTransferMinutes: 6,
    defaultWalkingMeters: 210,
    hasLifts: true,
    accessibilityNotes: 'Central elevators to all lower-level Amtrak tracks.',
    railwayAssistancePhone: '+1 800 872 7245',
    peakHours: [{ startHour: 7, endHour: 9 }, { startHour: 16, endHour: 19 }],
    currentCrowdLevel: 'LOW',
    crowdDataSource: 'SIMULATED',
    crowdUpdatedAt: new Date().toISOString(),
    indoorMapReady: true,
    platforms: [
      { platformNumber: '3', zone: 'Lower Level', hasElevator: true, hasEscalator: true, stairsRequired: false, distanceToConcourseMeters: 100 },
      { platformNumber: '7', zone: 'Lower Level', hasElevator: true, hasEscalator: true, stairsRequired: false, distanceToConcourseMeters: 120 },
    ],
  },
  {
    stationCode: 'WAS',
    name: 'Washington Union Station',
    city: 'Washington DC',
    lat: 38.897,
    lng: -77.0063,
    complexityScore: 1.4,
    baseTransferMinutes: 7,
    defaultWalkingMeters: 250,
    hasLifts: true,
    accessibilityNotes: 'High-level platforms at Gate A-L with ramp & elevator access.',
    railwayAssistancePhone: '+1 800 872 7245',
    peakHours: [{ startHour: 7, endHour: 9 }, { startHour: 16, endHour: 19 }],
    currentCrowdLevel: 'MODERATE',
    crowdDataSource: 'SIMULATED',
    crowdUpdatedAt: new Date().toISOString(),
    indoorMapReady: true,
    platforms: [
      { platformNumber: '11', zone: 'Upper Concourse', hasElevator: true, hasEscalator: true, stairsRequired: false, distanceToConcourseMeters: 120 },
    ],
  },
  {
    stationCode: 'NDLS',
    name: 'New Delhi Junction',
    city: 'New Delhi',
    lat: 28.6419,
    lng: 77.2194,
    complexityScore: 1.8,
    baseTransferMinutes: 10,
    defaultWalkingMeters: 380,
    hasLifts: true,
    accessibilityNotes: 'Battery-operated carts and lifts at Paharganj & Ajmeri Gate concourses.',
    railwayAssistancePhone: '139',
    peakHours: [{ startHour: 6, endHour: 10 }, { startHour: 17, endHour: 22 }],
    currentCrowdLevel: 'HIGH',
    crowdDataSource: 'SIMULATED',
    crowdUpdatedAt: new Date().toISOString(),
    indoorMapReady: true,
    platforms: [
      { platformNumber: '1', zone: 'West', hasElevator: true, hasEscalator: true, stairsRequired: false, distanceToConcourseMeters: 90 },
      { platformNumber: '12', zone: 'East', hasElevator: true, hasEscalator: true, stairsRequired: true, distanceToConcourseMeters: 240 },
    ],
  },
  {
    stationCode: 'AGC',
    name: 'Agra Cantt',
    city: 'Agra',
    lat: 27.1583,
    lng: 77.9903,
    complexityScore: 1.25,
    baseTransferMinutes: 6,
    defaultWalkingMeters: 220,
    hasLifts: true,
    accessibilityNotes: 'Foot-over-bridge with escalators & lifts between Platforms 1-6.',
    railwayAssistancePhone: '139',
    peakHours: [{ startHour: 7, endHour: 10 }, { startHour: 17, endHour: 21 }],
    currentCrowdLevel: 'MODERATE',
    crowdDataSource: 'SIMULATED',
    crowdUpdatedAt: new Date().toISOString(),
    indoorMapReady: true,
    platforms: [
      { platformNumber: '1', zone: 'Main', hasElevator: true, hasEscalator: true, stairsRequired: false, distanceToConcourseMeters: 75 },
      { platformNumber: '2', zone: 'Island', hasElevator: true, hasEscalator: true, stairsRequired: true, distanceToConcourseMeters: 120 },
      { platformNumber: '4', zone: 'Outer', hasElevator: false, hasEscalator: false, stairsRequired: true, distanceToConcourseMeters: 175 },
    ],
  },
  {
    stationCode: 'VGLJ',
    name: 'Virangana Lakshmibai Jhansi',
    city: 'Jhansi',
    lat: 25.4484,
    lng: 78.5541,
    complexityScore: 1.3,
    baseTransferMinutes: 6,
    defaultWalkingMeters: 210,
    hasLifts: true,
    accessibilityNotes: 'Lifts on Platforms 1-5; wheelchair assistance at Station Master office.',
    railwayAssistancePhone: '139',
    peakHours: [{ startHour: 8, endHour: 11 }, { startHour: 18, endHour: 22 }],
    currentCrowdLevel: 'MODERATE',
    crowdDataSource: 'SIMULATED',
    crowdUpdatedAt: new Date().toISOString(),
    indoorMapReady: true,
    platforms: [
      { platformNumber: '1', zone: 'Main', hasElevator: true, hasEscalator: true, stairsRequired: false, distanceToConcourseMeters: 80 },
      { platformNumber: '4', zone: 'Central', hasElevator: true, hasEscalator: false, stairsRequired: true, distanceToConcourseMeters: 145 },
    ],
  },
  {
    stationCode: 'BPL',
    name: 'Rani Kamalapati (Bhopal)',
    city: 'Bhopal',
    lat: 23.2297,
    lng: 77.4383,
    complexityScore: 1.2,
    baseTransferMinutes: 5,
    defaultWalkingMeters: 170,
    hasLifts: true,
    accessibilityNotes: 'Modern airport-style concourse with escalators and lifts to all platforms.',
    railwayAssistancePhone: '139',
    peakHours: [{ startHour: 7, endHour: 10 }, { startHour: 18, endHour: 21 }],
    currentCrowdLevel: 'LOW',
    crowdDataSource: 'SIMULATED',
    crowdUpdatedAt: new Date().toISOString(),
    indoorMapReady: true,
    platforms: [
      { platformNumber: '2', zone: 'Concourse', hasElevator: true, hasEscalator: true, stairsRequired: false, distanceToConcourseMeters: 85 },
    ],
  },
];

export const DEMO_USER_ID = 'usr_demo_passenger';

export async function ensureDatabaseSeeded(repo: FogModeRepository): Promise<void> {
  // Always ensure reference stations exist
  const existingStations = await repo.listStations();
  if (existingStations.length === 0) {
    for (const s of SEED_STATIONS) {
      await repo.saveStation(s);
    }
  }

  // Ensure Demo User exists
  const existingDemoUser = await repo.getUserByEmail('demo@fogmode.ai');
  if (!existingDemoUser) {
    const nowIso = new Date().toISOString();
    const demoUser: StoredUserRecord = {
      userId: DEMO_USER_ID,
      email: 'demo@fogmode.ai',
      name: 'Alex Mercer (Demo Passenger)',
      phone: '+1 555 019 2026',
      role: 'DEMO_JUDGE',
      passwordHash: hashPassword('FogMode2026!'),
      preferences: structuredClone(DEFAULT_USER_PREFERENCES),
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    await repo.saveUser(demoUser);

    // Seed 2 realistic active journeys with relative timestamps from now so demo always looks live
    const baseMs = Date.now();
    const min = (m: number) => new Date(baseMs + m * 60000).toISOString();

    const euroJourney: Journey = {
      journeyId: 'jrn_euro_cascade',
      userId: DEMO_USER_ID,
      title: 'London → Brussels → Cologne → Frankfurt (3-Leg Express)',
      status: 'ACTIVE',
      monitoringEnabled: true,
      overallRiskLevel: 'GREEN',
      createdAt: nowIso,
      updatedAt: nowIso,
      legs: [
        {
          legId: 'leg_eu_1',
          sequence: 0,
          trainNumber: 'EST9114',
          trainName: 'Eurostar High-Speed',
          originStationCode: 'STP',
          originStationName: 'London St Pancras International',
          destinationStationCode: 'BRU',
          destinationStationName: 'Brussels-Midi / Zuid',
          scheduledDeparture: min(-40),
          scheduledArrival: min(45),
          arrivalPlatform: '1',
          departurePlatform: '9',
          connectingStationCode: 'BRU',
        },
        {
          legId: 'leg_eu_2',
          sequence: 1,
          trainNumber: 'ICE315',
          trainName: 'ICE International',
          originStationCode: 'BRU',
          originStationName: 'Brussels-Midi / Zuid',
          destinationStationCode: 'CGN',
          destinationStationName: 'Cologne Hbf (Köln)',
          scheduledDeparture: min(68),
          scheduledArrival: min(175),
          arrivalPlatform: '3',
          departurePlatform: '6',
          connectingStationCode: 'CGN',
        },
        {
          legId: 'leg_eu_3',
          sequence: 2,
          trainNumber: 'ICE523',
          trainName: 'ICE Sprinter',
          originStationCode: 'CGN',
          originStationName: 'Cologne Hbf (Köln)',
          destinationStationCode: 'FRA',
          destinationStationName: 'Frankfurt (Main) Hbf',
          scheduledDeparture: min(198),
          scheduledArrival: min(260),
          arrivalPlatform: '7',
          departurePlatform: '6',
        },
      ],
    };

    const necJourney: Journey = {
      journeyId: 'jrn_nec_corridor',
      userId: DEMO_USER_ID,
      title: 'Boston → New York Penn → Washington DC',
      status: 'ACTIVE',
      monitoringEnabled: true,
      overallRiskLevel: 'GREEN',
      createdAt: nowIso,
      updatedAt: nowIso,
      legs: [
        {
          legId: 'leg_nec_1',
          sequence: 0,
          trainNumber: 'NE176',
          trainName: 'Northeast Regional 176',
          originStationCode: 'BOS',
          originStationName: 'Boston South Station',
          destinationStationCode: 'NYP',
          destinationStationName: 'New York Penn Station',
          scheduledDeparture: min(-20),
          scheduledArrival: min(85),
          arrivalPlatform: '4',
          departurePlatform: '3',
          connectingStationCode: 'NYP',
        },
        {
          legId: 'leg_nec_2',
          sequence: 1,
          trainNumber: 'AE2154',
          trainName: 'Acela Express 2154',
          originStationCode: 'NYP',
          originStationName: 'New York Penn Station',
          destinationStationCode: 'WAS',
          destinationStationName: 'Washington Union Station',
          scheduledDeparture: min(115),
          scheduledArrival: min(275),
          arrivalPlatform: '11',
          departurePlatform: '14',
        },
      ],
    };

    await repo.saveJourney(euroJourney);
    await repo.saveJourney(necJourney);

    await repo.saveNotifications([
      {
        notificationId: 'notif_seed_1',
        userId: DEMO_USER_ID,
        journeyId: euroJourney.journeyId,
        category: 'MONITORING_STARTED',
        severity: 'INFO',
        title: 'Fog Mode Monitoring Active',
        message:
          'Continuously tracking EST9114 → ICE315 → ICE523 across Brussels-Midi and Cologne Hbf (Demo Simulation Mode).',
        channelsAttempted: ['IN_APP', 'EMAIL'],
        channelsDelivered: ['IN_APP', 'EMAIL'],
        dedupeKey: `SEED_START_${euroJourney.journeyId}`,
        read: false,
        createdAt: nowIso,
      },
    ]);
  }
}
