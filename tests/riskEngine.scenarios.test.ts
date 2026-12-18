import { describe, expect, it } from 'vitest';
import {
  ConnectionRiskEngine,
  decideJourneyAlerts,
} from '@fogmode/core';
import { SEED_STATIONS } from '@fogmode/db';
import {
  DEFAULT_USER_PREFERENCES,
  Journey,
  StationInfo,
  TrainStatus,
  UserPreferences,
} from '@fogmode/shared';

const stationsMap: Record<string, StationInfo> = Object.fromEntries(
  SEED_STATIONS.map((s) => [s.stationCode, s])
);

const BASE_TIME = new Date('2026-12-18T10:00:00.000Z').getTime();
const isoAt = (minsFromBase: number) => new Date(BASE_TIME + minsFromBase * 60000).toISOString();

function makeThreeLegJourney(): Journey {
  return {
    journeyId: 'jrn_test_1',
    userId: 'usr_test',
    title: 'STP -> BRU -> CGN -> FRA',
    status: 'ACTIVE',
    monitoringEnabled: true,
    overallRiskLevel: 'GREEN',
    createdAt: isoAt(-60),
    updatedAt: isoAt(-60),
    legs: [
      {
        legId: 'leg_0',
        sequence: 0,
        trainNumber: 'EST9114',
        trainName: 'Eurostar',
        originStationCode: 'STP',
        originStationName: 'London St Pancras',
        destinationStationCode: 'BRU',
        destinationStationName: 'Brussels-Midi',
        scheduledDeparture: isoAt(0),
        scheduledArrival: isoAt(120),
        arrivalPlatform: '1',
        departurePlatform: '9',
        connectingStationCode: 'BRU',
      },
      {
        legId: 'leg_1',
        sequence: 1,
        trainNumber: 'ICE315',
        trainName: 'ICE International',
        originStationCode: 'BRU',
        originStationName: 'Brussels-Midi',
        destinationStationCode: 'CGN',
        destinationStationName: 'Cologne Hbf',
        scheduledDeparture: isoAt(150), // 30 min scheduled connection
        scheduledArrival: isoAt(260),
        arrivalPlatform: '3',
        departurePlatform: '6',
        connectingStationCode: 'CGN',
      },
      {
        legId: 'leg_2',
        sequence: 2,
        trainNumber: 'ICE523',
        trainName: 'ICE Sprinter',
        originStationCode: 'CGN',
        originStationName: 'Cologne Hbf',
        destinationStationCode: 'FRA',
        destinationStationName: 'Frankfurt Hbf',
        scheduledDeparture: isoAt(285), // 25 min scheduled connection
        scheduledArrival: isoAt(345),
        arrivalPlatform: '7',
        departurePlatform: '6',
      },
    ],
  };
}

function makeStatus(
  trainNumber: string,
  schedDep: string,
  schedArr: string,
  opts: Partial<TrainStatus> = {}
): TrainStatus {
  const delay = opts.delayMinutes ?? 0;
  return {
    trainNumber,
    trainName: `Train ${trainNumber}`,
    runningState: opts.runningState ?? (delay > 0 ? 'DELAYED' : 'ON_TIME'),
    delayMinutes: delay,
    scheduledDeparture: schedDep,
    estimatedDeparture: new Date(new Date(schedDep).getTime() + delay * 60000).toISOString(),
    scheduledArrival: schedArr,
    estimatedArrival: new Date(new Date(schedArr).getTime() + delay * 60000).toISOString(),
    progressPercent: 40,
    dataSource: opts.dataSource ?? (delay > 0 ? 'DELAYED' : 'SIMULATED'),
    lastUpdatedAt: opts.lastUpdatedAt ?? isoAt(0),
    fetchedAt: isoAt(0),
    uncertaintyMinutes: opts.uncertaintyMinutes ?? 2,
    statusMessage: opts.statusMessage ?? 'Test status',
    ...opts,
  };
}

describe('ConnectionRiskEngine & AlertDecisionEngine — Required Scenarios 1-10 & 13', () => {
  const engine = new ConnectionRiskEngine();

  it('Scenario 1: First train arrives on time -> GREEN', () => {
    const journey = makeThreeLegJourney();
    const statuses = {
      EST9114: makeStatus('EST9114', journey.legs[0].scheduledDeparture, journey.legs[0].scheduledArrival),
      ICE315: makeStatus('ICE315', journey.legs[1].scheduledDeparture, journey.legs[1].scheduledArrival),
      ICE523: makeStatus('ICE523', journey.legs[2].scheduledDeparture, journey.legs[2].scheduledArrival),
    };
    const res = engine.evaluateJourney({
      journey,
      trainStatuses: statuses,
      stations: stationsMap,
      preferences: DEFAULT_USER_PREFERENCES,
      nowIso: isoAt(0),
    });

    expect(res.assessments[0].riskLevel).toBe('GREEN');
    expect(res.overallRiskLevel).toBe('GREEN');
    expect(res.assessments[0].remainingBufferMinutes).toBeGreaterThanOrEqual(4);
  });

  it('Scenario 2: First train is delayed slightly (+11m) -> YELLOW', () => {
    const journey = makeThreeLegJourney();
    const statuses = {
      EST9114: makeStatus('EST9114', journey.legs[0].scheduledDeparture, journey.legs[0].scheduledArrival, {
        delayMinutes: 11,
      }),
      ICE315: makeStatus('ICE315', journey.legs[1].scheduledDeparture, journey.legs[1].scheduledArrival),
      ICE523: makeStatus('ICE523', journey.legs[2].scheduledDeparture, journey.legs[2].scheduledArrival),
    };
    const res = engine.evaluateJourney({
      journey,
      trainStatuses: statuses,
      stations: stationsMap,
      preferences: DEFAULT_USER_PREFERENCES,
      nowIso: isoAt(0),
    });

    expect(res.assessments[0].riskLevel).toBe('YELLOW');
    expect(res.assessments[0].availableConnectionMinutes).toBe(19);
  });

  it('Scenario 3: First train is delayed significantly (+28m) -> RED', () => {
    const journey = makeThreeLegJourney();
    const statuses = {
      EST9114: makeStatus('EST9114', journey.legs[0].scheduledDeparture, journey.legs[0].scheduledArrival, {
        delayMinutes: 28,
      }),
      ICE315: makeStatus('ICE315', journey.legs[1].scheduledDeparture, journey.legs[1].scheduledArrival),
      ICE523: makeStatus('ICE523', journey.legs[2].scheduledDeparture, journey.legs[2].scheduledArrival),
    };
    const res = engine.evaluateJourney({
      journey,
      trainStatuses: statuses,
      stations: stationsMap,
      preferences: DEFAULT_USER_PREFERENCES,
      nowIso: isoAt(0),
    });

    expect(res.assessments[0].riskLevel).toBe('RED');
    expect(res.assessments[0].missProbability).toBeGreaterThan(75);
  });

  it('Scenario 4: Connection has insufficient transfer time -> ORANGE/RED', () => {
    const journey = makeThreeLegJourney();
    // Tighten ICE315 departure so scheduled connection is only 7 minutes
    journey.legs[1].scheduledDeparture = isoAt(127);
    const statuses = {
      EST9114: makeStatus('EST9114', journey.legs[0].scheduledDeparture, journey.legs[0].scheduledArrival),
      ICE315: makeStatus('ICE315', journey.legs[1].scheduledDeparture, journey.legs[1].scheduledArrival),
      ICE523: makeStatus('ICE523', journey.legs[2].scheduledDeparture, journey.legs[2].scheduledArrival),
    };
    const res = engine.evaluateJourney({
      journey,
      trainStatuses: statuses,
      stations: stationsMap,
      preferences: DEFAULT_USER_PREFERENCES,
      nowIso: isoAt(0),
    });

    expect(['ORANGE', 'RED']).toContain(res.assessments[0].riskLevel);
    expect(res.assessments[0].remainingBufferMinutes).toBeLessThan(0);
  });

  it('Scenario 5: Connecting train is also delayed (+18m), offsetting inbound delay (+14m)', () => {
    const journey = makeThreeLegJourney();
    const statuses = {
      EST9114: makeStatus('EST9114', journey.legs[0].scheduledDeparture, journey.legs[0].scheduledArrival, {
        delayMinutes: 14,
      }),
      ICE315: makeStatus('ICE315', journey.legs[1].scheduledDeparture, journey.legs[1].scheduledArrival, {
        delayMinutes: 18,
      }),
      ICE523: makeStatus('ICE523', journey.legs[2].scheduledDeparture, journey.legs[2].scheduledArrival),
    };
    const res = engine.evaluateJourney({
      journey,
      trainStatuses: statuses,
      stations: stationsMap,
      preferences: DEFAULT_USER_PREFERENCES,
      nowIso: isoAt(0),
    });

    expect(res.assessments[0].riskLevel).toBe('GREEN');
    expect(res.assessments[0].availableConnectionMinutes).toBe(34);
  });

  it('Scenario 6: Connecting train is cancelled -> RED with 99% miss probability', () => {
    const journey = makeThreeLegJourney();
    const statuses = {
      EST9114: makeStatus('EST9114', journey.legs[0].scheduledDeparture, journey.legs[0].scheduledArrival),
      ICE315: makeStatus('ICE315', journey.legs[1].scheduledDeparture, journey.legs[1].scheduledArrival, {
        runningState: 'CANCELLED',
        dataSource: 'LIVE',
      }),
      ICE523: makeStatus('ICE523', journey.legs[2].scheduledDeparture, journey.legs[2].scheduledArrival),
    };
    const res = engine.evaluateJourney({
      journey,
      trainStatuses: statuses,
      stations: stationsMap,
      preferences: DEFAULT_USER_PREFERENCES,
      nowIso: isoAt(0),
    });

    expect(res.assessments[0].riskLevel).toBe('RED');
    expect(res.assessments[0].missProbability).toBe(99);
    expect(res.assessments[0].explanation).toContain('CANCELLED');
  });

  it('Scenario 7: Train status API becomes unavailable -> UNCERTAIN confidence, never fake accuracy', () => {
    const journey = makeThreeLegJourney();
    const statuses = {
      EST9114: makeStatus('EST9114', journey.legs[0].scheduledDeparture, journey.legs[0].scheduledArrival, {
        runningState: 'UNKNOWN',
        dataSource: 'UNAVAILABLE',
      }),
      ICE315: makeStatus('ICE315', journey.legs[1].scheduledDeparture, journey.legs[1].scheduledArrival),
      ICE523: makeStatus('ICE523', journey.legs[2].scheduledDeparture, journey.legs[2].scheduledArrival),
    };
    const res = engine.evaluateJourney({
      journey,
      trainStatuses: statuses,
      stations: stationsMap,
      preferences: DEFAULT_USER_PREFERENCES,
      nowIso: isoAt(0),
    });

    expect(res.assessments[0].isApiUnavailable).toBe(true);
    expect(res.assessments[0].confidenceLevel).toBe('UNCERTAIN');
    expect(res.assessments[0].explanation).toContain('UNAVAILABLE');
  });

  it('Scenario 8: Train data becomes outdated (>10m old) -> isStaleData=true & LOW confidence', () => {
    const journey = makeThreeLegJourney();
    const statuses = {
      EST9114: makeStatus('EST9114', journey.legs[0].scheduledDeparture, journey.legs[0].scheduledArrival, {
        lastUpdatedAt: isoAt(-25),
      }),
      ICE315: makeStatus('ICE315', journey.legs[1].scheduledDeparture, journey.legs[1].scheduledArrival),
      ICE523: makeStatus('ICE523', journey.legs[2].scheduledDeparture, journey.legs[2].scheduledArrival),
    };
    const res = engine.evaluateJourney({
      journey,
      trainStatuses: statuses,
      stations: stationsMap,
      preferences: DEFAULT_USER_PREFERENCES,
      nowIso: isoAt(0),
    });

    expect(res.assessments[0].isStaleData).toBe(true);
    expect(res.assessments[0].confidenceLevel).toBe('LOW');
    expect(res.assessments[0].uncertaintyMinutes).toBeGreaterThan(5);
  });

  it('Scenario 9: Passenger has longer walking-time / accessibility requirement -> elevates risk', () => {
    const journey = makeThreeLegJourney();
    const slowEmergencyPrefs: UserPreferences = {
      ...DEFAULT_USER_PREFERENCES,
      walkingSpeed: 'SLOW',
      emergencyRequirements: {
        elderlyPassenger: true,
        travelingWithChildren: false,
        accessibilityRequired: true,
        additionalTransferMinutes: 8,
      },
    };
    const statuses = {
      EST9114: makeStatus('EST9114', journey.legs[0].scheduledDeparture, journey.legs[0].scheduledArrival, {
        delayMinutes: 5,
      }),
      ICE315: makeStatus('ICE315', journey.legs[1].scheduledDeparture, journey.legs[1].scheduledArrival),
      ICE523: makeStatus('ICE523', journey.legs[2].scheduledDeparture, journey.legs[2].scheduledArrival),
    };
    const res = engine.evaluateJourney({
      journey,
      trainStatuses: statuses,
      stations: stationsMap,
      preferences: slowEmergencyPrefs,
      nowIso: isoAt(0),
    });

    expect(res.assessments[0].requiredTransferMinutes).toBeGreaterThan(20);
    expect(['ORANGE', 'RED']).toContain(res.assessments[0].riskLevel);
  });

  it('Scenario 10: Multiple connecting trains affected -> downstream cascade flagged', () => {
    const journey = makeThreeLegJourney();
    const statuses = {
      EST9114: makeStatus('EST9114', journey.legs[0].scheduledDeparture, journey.legs[0].scheduledArrival, {
        delayMinutes: 30,
      }),
      ICE315: makeStatus('ICE315', journey.legs[1].scheduledDeparture, journey.legs[1].scheduledArrival),
      ICE523: makeStatus('ICE523', journey.legs[2].scheduledDeparture, journey.legs[2].scheduledArrival),
    };
    const res = engine.evaluateJourney({
      journey,
      trainStatuses: statuses,
      stations: stationsMap,
      preferences: DEFAULT_USER_PREFERENCES,
      nowIso: isoAt(0),
    });

    expect(res.assessments[0].riskLevel).toBe('RED');
    expect(res.assessments[1].cascadeAffected).toBe(true);
    expect(res.assessments[1].riskLevel).not.toBe('GREEN');
  });

  it('Scenario 13: Duplicate alerts are suppressed during cooldown window', () => {
    const journey = makeThreeLegJourney();
    const statuses = {
      EST9114: makeStatus('EST9114', journey.legs[0].scheduledDeparture, journey.legs[0].scheduledArrival, {
        delayMinutes: 25,
      }),
      ICE315: makeStatus('ICE315', journey.legs[1].scheduledDeparture, journey.legs[1].scheduledArrival),
      ICE523: makeStatus('ICE523', journey.legs[2].scheduledDeparture, journey.legs[2].scheduledArrival),
    };
    const eval1 = engine.evaluateJourney({
      journey,
      trainStatuses: statuses,
      stations: stationsMap,
      preferences: DEFAULT_USER_PREFERENCES,
      nowIso: isoAt(0),
    });

    const firstDecision = decideJourneyAlerts({
      userId: journey.userId,
      journey,
      assessments: eval1.assessments,
      previousAssessments: [],
      trainStatuses: statuses,
      existingAlerts: [],
      preferences: DEFAULT_USER_PREFERENCES.notifications,
      hasAlternativeRoutes: true,
      nowIso: isoAt(0),
    });

    expect(firstDecision.notificationsToEmit.length).toBeGreaterThan(0);

    // Repeat evaluation 2 minutes later with same status -> must suppress duplicates
    const secondDecision = decideJourneyAlerts({
      userId: journey.userId,
      journey,
      assessments: eval1.assessments,
      previousAssessments: eval1.assessments,
      trainStatuses: statuses,
      existingAlerts: firstDecision.notificationsToEmit,
      preferences: DEFAULT_USER_PREFERENCES.notifications,
      hasAlternativeRoutes: true,
      nowIso: isoAt(2),
    });

    expect(secondDecision.notificationsToEmit.length).toBe(0);
    expect(secondDecision.suppressedReasons.length).toBeGreaterThan(0);
  });
});
