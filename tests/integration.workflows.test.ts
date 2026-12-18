import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Server } from 'node:http';
import { LocalFileRepository } from '@fogmode/db';
import { createFogModeApp, BuiltBackend } from '@fogmode/backend';

describe('FOG MODE 2.0 Backend Integration — Scenarios 11, 12, 14, 15 & Core APIs', () => {
  let built: BuiltBackend;
  let server: Server;
  let baseUrl: string;
  let token: string;

  beforeAll(async () => {
    const inMemoryRepo = new LocalFileRepository(); // Pure in-memory for clean test isolation
    built = await createFogModeApp({
      repo: inMemoryRepo,
      config: {
        port: 0,
        appStage: 'demo',
        trainDataProvider: 'demo',
      },
    });
    await new Promise<void>((resolve) => {
      server = built.app.listen(0, () => {
        const addr = server.address();
        const port = typeof addr === 'object' && addr ? addr.port : 4099;
        baseUrl = `http://127.0.0.1:${port}/api`;
        resolve();
      });
    });

    // Authenticate via demo-login
    const loginRes = await fetch(`${baseUrl}/auth/demo-login`, { method: 'POST' });
    const loginBody = (await loginRes.json()) as { token: string };
    token = loginBody.token;
  });

  afterAll(async () => {
    built.orchestrator.stopBackgroundLoop();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  });

  it('Scenario 11: Alternative route is available & journey recovery succeeds', async () => {
    // Inject +32m delay on EST9114 -> Brussels-Midi to Frankfurt corridor
    const triggerRes = await fetch(`${baseUrl}/demo/trigger-risk`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ journeyId: 'jrn_euro_cascade', severity: 'RED' }),
    });
    expect(triggerRes.status).toBe(200);
    const triggerBody = (await triggerRes.json()) as {
      journeys: Array<{ journey: { journeyId: string; overallRiskLevel: string }; alternativeRoutes: Array<{ routeId: string; isRecommended: boolean }> }>;
    };

    const euro = triggerBody.journeys.find((j) => j.journey.journeyId === 'jrn_euro_cascade')!;
    expect(euro.journey.overallRiskLevel).toBe('RED');
    expect(euro.alternativeRoutes.length).toBeGreaterThan(0);
    expect(euro.alternativeRoutes[0].isRecommended).toBe(true);

    // Adopt recommended recovery route
    const recoverRes = await fetch(`${baseUrl}/journeys/jrn_euro_cascade/recover`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ routeId: euro.alternativeRoutes[0].routeId }),
    });
    expect(recoverRes.status).toBe(200);
    const recoverBody = (await recoverRes.json()) as {
      snapshot: { journey: { status: string; monitoringEnabled: boolean } };
    };
    expect(recoverBody.snapshot.journey.status).toBe('RECOVERED');
    expect(recoverBody.snapshot.journey.monitoringEnabled).toBe(true);
  });

  it('Scenario 12: No alternative route available -> returns empty routes cleanly without inventing data', async () => {
    const now = Date.now();
    const min = (m: number) => new Date(now + m * 60000).toISOString();

    const createRes = await fetch(`${baseUrl}/journeys`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        title: 'Remote Branch -> NOALT',
        legs: [
          {
            trainNumber: 'RM101',
            trainName: 'Remote Express',
            originStationCode: 'BOS',
            originStationName: 'Boston South',
            destinationStationCode: 'NOALT',
            destinationStationName: 'Isolated Junction',
            scheduledDeparture: min(10),
            scheduledArrival: min(70),
          },
          {
            trainNumber: 'RM102',
            trainName: 'Island Shuttle',
            originStationCode: 'NOALT',
            originStationName: 'Isolated Junction',
            destinationStationCode: 'NOALT',
            destinationStationName: 'Isolated Terminal',
            scheduledDeparture: min(75),
            scheduledArrival: min(120),
          },
        ],
      }),
    });
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as {
      snapshot: { journey: { journeyId: string } };
    };

    // Delay RM101 so connection becomes RED
    await fetch(`${baseUrl}/demo/train`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ trainNumber: 'RM101', delayMinutes: 25 }),
    });

    const routesRes = await fetch(`${baseUrl}/journeys/${created.snapshot.journey.journeyId}/routes`, {
      headers: authHeaders(),
    });
    expect(routesRes.status).toBe(200);
    const routesBody = (await routesRes.json()) as { routes: unknown[] };
    expect(routesBody.routes).toEqual([]);
  });

  it('Scenarios 14 & 15: Offline snapshot persistence & monitoring resumes seamlessly after reconnect', async () => {
    // 1. Simulate API / connectivity outage
    const outageRes = await fetch(`${baseUrl}/demo/outage`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ outage: true }),
    });
    expect(outageRes.status).toBe(200);
    const outageBody = (await outageRes.json()) as {
      journeys: Array<{
        journey: { journeyId: string };
        trainStatuses: Record<string, { dataSource: string }>;
        riskAssessments: Array<{ confidenceLevel: string; isApiUnavailable: boolean }>;
      }>;
    };

    const necDuringOutage = outageBody.journeys.find(
      (j) => j.journey.journeyId === 'jrn_nec_corridor'
    )!;
    expect(necDuringOutage.trainStatuses['NE176'].dataSource).toBe('UNAVAILABLE');
    expect(necDuringOutage.riskAssessments[0].confidenceLevel).toBe('UNCERTAIN');

    // 2. Restore connectivity and run monitoring sweep -> risk confidence recovers
    await fetch(`${baseUrl}/demo/outage`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ outage: false }),
    });
    await built.orchestrator.runAllMonitoredEvaluations();

    const recoveredRes = await fetch(`${baseUrl}/journeys/jrn_nec_corridor`, {
      headers: authHeaders(),
    });
    const recoveredBody = (await recoveredRes.json()) as {
      snapshot: {
        trainStatuses: Record<string, { dataSource: string }>;
        riskAssessments: Array<{ confidenceLevel: string; isApiUnavailable: boolean }>;
      };
    };
    expect(recoveredBody.snapshot.riskAssessments[0].isApiUnavailable).toBe(false);
    expect(recoveredBody.snapshot.riskAssessments[0].confidenceLevel).not.toBe('UNCERTAIN');
  });

  it('AI Assistant responds accurately using journey context without inventing schedules', async () => {
    const res = await fetch(`${baseUrl}/assistant/chat`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        message: 'How much transfer time do I have?',
        journeyId: 'jrn_nec_corridor',
      }),
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      reply: { content: string; providerUsed: string };
    };
    expect(body.reply.providerUsed).toBe('DETERMINISTIC_FALLBACK');
    expect(body.reply.content).toContain('New York Penn Station');
  });

  it('GPS Location endpoint enforces explicit passenger consent', async () => {
    const denied = await fetch(`${baseUrl}/profile/location`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({ consentGranted: false, mode: 'GPS', lat: 51.53, lng: -0.12 }),
    });
    expect(denied.status).toBe(403);

    const allowed = await fetch(`${baseUrl}/profile/location`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({ consentGranted: true, mode: 'GPS', lat: 51.5319, lng: -0.1263 }),
    });
    expect(allowed.status).toBe(200);
    const body = (await allowed.json()) as { location: { nearestStationCode: string } };
    expect(body.location.nearestStationCode).toBe('STP');
  });
});
