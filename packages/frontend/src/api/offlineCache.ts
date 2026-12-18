import {
  MonitoringSnapshot,
  NotificationRecord,
  StationInfo,
  UserProfile,
} from '@fogmode/shared';

const CACHE_KEY = 'fogmode_offline_cache_v2';

export interface OfflineCachePayload {
  user?: UserProfile;
  journeys: MonitoringSnapshot[];
  notifications: NotificationRecord[];
  stations: StationInfo[];
  cachedAt: string;
}

export function readOfflineCache(): OfflineCachePayload | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as OfflineCachePayload;
  } catch {
    return null;
  }
}

export function writeOfflineCache(patch: Partial<OfflineCachePayload>): void {
  try {
    const existing = readOfflineCache() ?? {
      journeys: [],
      notifications: [],
      stations: [],
      cachedAt: new Date().toISOString(),
    };
    const next: OfflineCachePayload = {
      ...existing,
      ...patch,
      cachedAt: new Date().toISOString(),
    };
    localStorage.setItem(CACHE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearOfflineCache(): void {
  localStorage.removeItem(CACHE_KEY);
}
