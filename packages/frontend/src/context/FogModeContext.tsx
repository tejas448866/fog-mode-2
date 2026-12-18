import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DemoSimulationState,
  MonitoringSnapshot,
  NotificationRecord,
  PassengerLocationContext,
  StationInfo,
} from '@fogmode/shared';
import { API_BASE, api, getStoredToken } from '../api/client';
import { readOfflineCache, writeOfflineCache } from '../api/offlineCache';
import { useAuth } from './AuthContext';

interface FogModeContextValue {
  journeys: MonitoringSnapshot[];
  selectedJourneyId: string | null;
  setSelectedJourneyId: (id: string | null) => void;
  selectedSnapshot: MonitoringSnapshot | undefined;
  notifications: NotificationRecord[];
  unreadCount: number;
  stations: StationInfo[];
  location: PassengerLocationContext | null;
  demoState: DemoSimulationState | null;
  isDemoMode: boolean;
  isOffline: boolean;
  simulatedOffline: boolean;
  setSimulatedOffline: (offline: boolean) => void;
  lastSyncedAt: string | null;
  loadingData: boolean;
  syncError: string | null;
  demoDrawerOpen: boolean;
  setDemoDrawerOpen: (open: boolean) => void;
  refreshAll: () => Promise<void>;
  setJourneysFromMutation: (next: MonitoringSnapshot[], demoState?: DemoSimulationState) => void;
  setLocation: (loc: PassengerLocationContext) => void;
}

const FogModeContext = createContext<FogModeContextValue | null>(null);

export function FogModeProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [journeys, setJourneys] = useState<MonitoringSnapshot[]>([]);
  const [selectedJourneyId, setSelectedJourneyId] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [stations, setStations] = useState<StationInfo[]>([]);
  const [location, setLocation] = useState<PassengerLocationContext | null>(null);
  const [demoState, setDemoState] = useState<DemoSimulationState | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [browserOffline, setBrowserOffline] = useState(!navigator.onLine);
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [demoDrawerOpen, setDemoDrawerOpen] = useState(false);

  const isOffline = browserOffline || simulatedOffline;

  const applyOfflineFallback = useCallback(() => {
    const cached = readOfflineCache();
    if (cached) {
      setJourneys(
        cached.journeys.map((j) => ({
          ...j,
          isOfflineSnapshot: true,
        }))
      );
      setNotifications(cached.notifications);
      setStations(cached.stations);
      setLastSyncedAt(cached.cachedAt);
      if (!selectedJourneyId && cached.journeys[0]) {
        setSelectedJourneyId(cached.journeys[0].journey.journeyId);
      }
    }
  }, [selectedJourneyId]);

  const refreshAll = useCallback(async () => {
    if (!user) return;
    if (isOffline) {
      applyOfflineFallback();
      return;
    }

    setLoadingData(true);
    setSyncError(null);
    try {
      const [jRes, nRes, sRes, pRes, dRes] = await Promise.all([
        api.listJourneys(),
        api.listNotifications(),
        api.listStations(),
        api.getProfile(),
        api.getDemoState(),
      ]);

      setJourneys(jRes.journeys);
      setNotifications(nRes.notifications);
      setStations(sRes.stations);
      setLocation(pRes.location);
      setDemoState(dRes.simulationState);
      setIsDemoMode(dRes.isDemoMode);

      const now = new Date().toISOString();
      setLastSyncedAt(now);

      if (jRes.journeys.length > 0) {
        setSelectedJourneyId((prev) =>
          prev && jRes.journeys.some((j) => j.journey.journeyId === prev)
            ? prev
            : jRes.journeys[0].journey.journeyId
        );
      }

      if (user.preferences.privacy.offlineCachingEnabled) {
        writeOfflineCache({
          user: pRes.user,
          journeys: jRes.journeys,
          notifications: nRes.notifications,
          stations: sRes.stations,
        });
      }
    } catch (err) {
      setSyncError((err as Error).message);
      applyOfflineFallback();
    } finally {
      setLoadingData(false);
    }
  }, [user, isOffline, applyOfflineFallback]);

  useEffect(() => {
    const onOnline = () => {
      setBrowserOffline(false);
      void refreshAll();
    };
    const onOffline = () => {
      setBrowserOffline(true);
      applyOfflineFallback();
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [refreshAll, applyOfflineFallback]);

  // Initial load & auto-sync when connectivity is restored
  useEffect(() => {
    if (user && !isOffline) {
      void refreshAll();
    } else if (user && isOffline) {
      applyOfflineFallback();
    }
  }, [user, isOffline, refreshAll, applyOfflineFallback]);

  // Server-Sent Events subscription for real-time backend monitoring updates
  useEffect(() => {
    if (!user || isOffline) return;
    const token = getStoredToken();
    if (!token) return;

    const es = new EventSource(`${API_BASE}/events/stream?token=${encodeURIComponent(token)}`);
    es.addEventListener('journey_update', (ev) => {
      try {
        const snap = JSON.parse((ev as MessageEvent).data) as MonitoringSnapshot;
        setJourneys((prev) => {
          const exists = prev.some((p) => p.journey.journeyId === snap.journey.journeyId);
          const next = exists
            ? prev.map((p) => (p.journey.journeyId === snap.journey.journeyId ? snap : p))
            : [snap, ...prev];
          writeOfflineCache({ journeys: next });
          return next;
        });
        setLastSyncedAt(new Date().toISOString());
      } catch {
        // ignore parse errors
      }
    });

    es.addEventListener('notifications', (ev) => {
      try {
        const incoming = JSON.parse((ev as MessageEvent).data) as NotificationRecord[];
        setNotifications((prev) => {
          const existingIds = new Set(prev.map((n) => n.notificationId));
          const merged = [...incoming.filter((n) => !existingIds.has(n.notificationId)), ...prev];
          writeOfflineCache({ notifications: merged });
          return merged;
        });
      } catch {
        // ignore
      }
    });

    return () => es.close();
  }, [user, isOffline]);

  const setJourneysFromMutation = useCallback(
    (next: MonitoringSnapshot[], nextDemo?: DemoSimulationState) => {
      setJourneys(next);
      if (nextDemo) setDemoState(nextDemo);
      setLastSyncedAt(new Date().toISOString());
      writeOfflineCache({ journeys: next });
      void api.listNotifications().then((res) => setNotifications(res.notifications)).catch(() => {});
    },
    []
  );

  const selectedSnapshot =
    journeys.find((j) => j.journey.journeyId === selectedJourneyId) ?? journeys[0];

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <FogModeContext.Provider
      value={{
        journeys,
        selectedJourneyId,
        setSelectedJourneyId,
        selectedSnapshot,
        notifications,
        unreadCount,
        stations,
        location,
        demoState,
        isDemoMode,
        isOffline,
        simulatedOffline,
        setSimulatedOffline,
        lastSyncedAt,
        loadingData,
        syncError,
        demoDrawerOpen,
        setDemoDrawerOpen,
        refreshAll,
        setJourneysFromMutation,
        setLocation,
      }}
    >
      {children}
    </FogModeContext.Provider>
  );
}

export function useFogMode(): FogModeContextValue {
  const ctx = useContext(FogModeContext);
  if (!ctx) throw new Error('useFogMode must be used inside FogModeProvider');
  return ctx;
}
