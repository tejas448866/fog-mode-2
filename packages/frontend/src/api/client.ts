import {
  AlternativeRouteOption,
  AssistantChatMessage,
  ConnectionRiskAssessment,
  DemoSimulationState,
  MonitoringSnapshot,
  NotificationRecord,
  PassengerLocationContext,
  StationInfo,
  UserProfile,
} from '@fogmode/shared';

const API_BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'fogmode_jwt_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });

  if (!res.ok) {
    let errMsg = `HTTP ${res.status}`;
    try {
      const body = (await res.json()) as { error?: string; message?: string };
      errMsg = body.error || body.message || errMsg;
    } catch {
      // ignore
    }
    throw new Error(errMsg);
  }
  return (await res.json()) as T;
}

export const api = {
  // Auth
  register: (body: { name: string; email: string; password: string; phone?: string }) =>
    apiFetch<{ token: string; user: UserProfile }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  login: (body: { email: string; password: string }) =>
    apiFetch<{ token: string; user: UserProfile }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  demoLogin: () =>
    apiFetch<{ token: string; user: UserProfile }>('/auth/demo-login', { method: 'POST' }),
  me: () => apiFetch<{ user: UserProfile }>('/auth/me'),

  // Profile & Location
  getProfile: () =>
    apiFetch<{ user: UserProfile; location: PassengerLocationContext | null }>('/profile'),
  updatePreferences: (body: Record<string, unknown>) =>
    apiFetch<{ user: UserProfile }>('/profile/preferences', {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  updateLocation: (body: {
    consentGranted: boolean;
    mode: 'GPS' | 'MANUAL' | 'UNSET';
    lat?: number;
    lng?: number;
    manualStationCode?: string;
  }) =>
    apiFetch<{ location: PassengerLocationContext }>('/profile/location', {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  // Journeys
  listJourneys: () => apiFetch<{ journeys: MonitoringSnapshot[] }>('/journeys'),
  getJourney: (id: string) => apiFetch<{ snapshot: MonitoringSnapshot }>(`/journeys/${id}`),
  createJourney: (body: Record<string, unknown>) =>
    apiFetch<{ snapshot: MonitoringSnapshot }>('/journeys', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateJourney: (id: string, body: Record<string, unknown>) =>
    apiFetch<{ snapshot: MonitoringSnapshot }>(`/journeys/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteJourney: (id: string) => apiFetch<{ ok: boolean }>(`/journeys/${id}`, { method: 'DELETE' }),
  toggleMonitoring: (id: string, enabled: boolean) =>
    apiFetch<{ snapshot: MonitoringSnapshot }>(`/journeys/${id}/monitoring`, {
      method: 'POST',
      body: JSON.stringify({ enabled }),
    }),
  evaluateJourney: (id: string) =>
    apiFetch<{ snapshot: MonitoringSnapshot }>(`/journeys/${id}/evaluate`, { method: 'POST' }),
  recoverJourney: (id: string, routeId: string) =>
    apiFetch<{ snapshot: MonitoringSnapshot; adoptedRoute: AlternativeRouteOption }>(
      `/journeys/${id}/recover`,
      { method: 'POST', body: JSON.stringify({ routeId }) }
    ),
  getRiskHistory: (id: string) =>
    apiFetch<{ history: ConnectionRiskAssessment[] }>(`/journeys/${id}/risk-history`),
  getRoutes: (id: string) =>
    apiFetch<{ routes: AlternativeRouteOption[]; message: string }>(`/journeys/${id}/routes`),

  // Stations
  listStations: () => apiFetch<{ stations: StationInfo[] }>('/stations'),
  updateStationTransfer: (code: string, body: { baseTransferMinutes?: number; currentCrowdLevel?: string }) =>
    apiFetch<{ station: StationInfo }>(`/stations/${code}/transfer`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  // Notifications
  listNotifications: () =>
    apiFetch<{ notifications: NotificationRecord[]; unreadCount: number }>('/notifications'),
  markNotificationRead: (id: string, read = true) =>
    apiFetch<{ ok: boolean }>(`/notifications/${id}/read`, {
      method: 'PATCH',
      body: JSON.stringify({ read }),
    }),
  markAllNotificationsRead: () =>
    apiFetch<{ updated: number }>('/notifications/read-all', { method: 'POST' }),
  getNotificationReceipts: () =>
    apiFetch<{ receipts: Array<Record<string, unknown>> }>('/notifications/receipts'),

  // AI Assistant
  chatAssistant: (body: {
    message: string;
    journeyId?: string;
    history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  }) => apiFetch<{ reply: AssistantChatMessage }>('/assistant/chat', {
    method: 'POST',
    body: JSON.stringify(body),
  }),

  // Demo Controls
  getDemoState: () =>
    apiFetch<{ simulationState: DemoSimulationState; isDemoMode: boolean }>('/demo/state'),
  mutateDemoTrain: (body: Record<string, unknown>) =>
    apiFetch<{ simulationState: DemoSimulationState; journeys: MonitoringSnapshot[] }>(
      '/demo/train',
      { method: 'POST', body: JSON.stringify(body) }
    ),
  mutateDemoStation: (body: Record<string, unknown>) =>
    apiFetch<{ simulationState: DemoSimulationState; journeys: MonitoringSnapshot[] }>(
      '/demo/station',
      { method: 'POST', body: JSON.stringify(body) }
    ),
  setDemoOutage: (outage: boolean) =>
    apiFetch<{ simulationState: DemoSimulationState; journeys: MonitoringSnapshot[] }>(
      '/demo/outage',
      { method: 'POST', body: JSON.stringify({ outage }) }
    ),
  triggerDemoRisk: (journeyId?: string, severity: 'YELLOW' | 'ORANGE' | 'RED' = 'RED') =>
    apiFetch<{ simulationState: DemoSimulationState; journeys: MonitoringSnapshot[] }>(
      '/demo/trigger-risk',
      { method: 'POST', body: JSON.stringify({ journeyId, severity }) }
    ),
  resetDemo: () =>
    apiFetch<{ simulationState: DemoSimulationState; journeys: MonitoringSnapshot[] }>(
      '/demo/reset',
      { method: 'POST' }
    ),

  // Live IRCTC RapidAPI Endpoints (Vercel serverless / local proxy)
  irctcTrainStatus: (params: { trainNo: string; startDay?: string; force?: boolean }) => {
    const qs = new URLSearchParams({
      trainNo: params.trainNo.trim(),
      startDay: params.startDay ?? '0',
    });
    if (params.force) qs.set('force', '1');
    return apiFetch<IrctcTrainStatusResponse>(`/train-status?${qs.toString()}`);
  },
  irctcRoutesBetween: (params: { from: string; to: string; date?: string; force?: boolean }) => {
    const qs = new URLSearchParams({
      from: params.from.trim().toUpperCase(),
      to: params.to.trim().toUpperCase(),
    });
    if (params.date) qs.set('date', params.date);
    if (params.force) qs.set('force', '1');
    return apiFetch<IrctcRoutesBetweenResponse>(`/routes-between?${qs.toString()}`);
  },
};

export interface IrctcQuota {
  remaining?: number;
  limit?: number;
}

export interface IrctcStop {
  stationCode: string;
  stationName: string;
  sta: string;
  std: string;
  eta: string;
  etd: string;
  delayMinutes: number;
  departureDelayMinutes: number;
  day: number;
  platform?: string;
  lat?: number;
  lng?: number;
  passed: boolean;
  current?: boolean;
}

export interface IrctcTrainStatusResponse {
  ok: boolean;
  cached: boolean;
  fetchedAt: string;
  quota?: IrctcQuota;
  error?: string;
  train?: {
    trainNumber: string;
    trainName: string;
    trainStartDate?: string;
    sourceStationCode: string;
    destinationStationCode: string;
    delayMinutes: number;
    currentStationCode?: string;
    currentStationName?: string;
    platform?: string;
    eta?: string;
    etd?: string;
    curStnSta?: string;
    curStnStd?: string;
    statusAsOf?: string;
    statusAsOfMinutes?: number;
    updateTime?: string;
    dataFrom?: string;
    aheadDistanceText?: string;
    advisoryMessage?: string;
    atDestination?: boolean;
    lat?: number;
    lng?: number;
    stops: IrctcStop[];
  };
}

export interface IrctcRouteLeg {
  legId: string;
  sequence: number;
  trainNumber: string;
  trainName: string;
  originStationCode: string;
  originStationName: string;
  destinationStationCode: string;
  destinationStationName: string;
  scheduledDeparture: string;
  scheduledArrival: string;
  departurePlatform?: string;
  arrivalPlatform?: string;
}

export interface IrctcRouteOption {
  routeId: string;
  isRecommended: boolean;
  recommendationScore: number;
  recommendationReason: string;
  departureTime: string;
  expectedArrival: string;
  totalDurationMinutes: number;
  additionalWaitMinutes: number;
  transferCount: number;
  interchangeStations: string[];
  dataSource: string;
  accessibilityCompliant: boolean;
  legs: IrctcRouteLeg[];
}

export interface IrctcRoutesBetweenResponse {
  ok: boolean;
  cached: boolean;
  fetchedAt: string;
  quota?: IrctcQuota;
  error?: string;
  routes: IrctcRouteOption[];
}

export { API_BASE };
