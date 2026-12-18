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
};

export { API_BASE };
