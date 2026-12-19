import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  BASE_STATIONS,
  computeJourneySnapshot,
  createInitialJourneys
} from '../engine/riskEngine';
import { isDemoMode } from '../lib/demoMode';
import { notifyUser } from '../components/fog/notify';
import type {
  AlternativeRoute,
  ChatMessage,
  CrowdLevel,
  DataMode,
  DemoSimulationState,
  Journey,
  JourneySnapshot,
  LiveApiQuota,
  LiveProviderMeta,
  LiveStopInfo,
  LocationState,
  NotificationItem,
  NotificationReceipt,
  StationInfo,
  TrainLeg,
  TrainStatus,
  UserPreferences,
  UserProfile
} from '../types/fogMode';

const OFFLINE_CACHE_KEY = 'fogmode_offline_cache_v3';
const LIVE_IRCTC_CACHE_KEY = 'fogmode_live_irctc_v1';

export interface CustomInterchangeResult {
  ok: boolean;
  error?: string;
  journeyId?: string;
  cached?: boolean;
  train1Number: string;
  train1Name: string;
  train1DelayMinutes: number;
  train1CurrentStation: string;
  train1StatusAsOf?: string;
  interchangeCode: string;
  interchangeName: string;
  interchangeStaClock?: string;
  interchangeEtaClock?: string;
  interchangePlatform?: string;
  interchangeDelayMinutes: number;
  train2Number: string;
  train2Name: string;
  train2DelayMinutes: number;
  train2StdClock?: string;
  train2EtdClock?: string;
  train2Platform?: string;
  availableConnectionMinutes: number;
  requiredTransferMinutes: number;
  remainingBufferMinutes: number;
  riskLevel: 'GREEN' | 'YELLOW' | 'ORANGE' | 'RED';
  alertMessage: string;
  /** Live stops for train 1 (radar / alerts). */
  stops?: LiveStopInfo[];
  provider?: string;
  fetchedAt?: string;
  stale?: boolean;
  destinationCode?: string;
  destinationName?: string;
  interchangeEtaIso?: string;
  train2DepIso?: string;
  train1Cancelled?: boolean;
}

function istDateClockToIso(clock: string | undefined, baseDateStr: string | undefined, dayOffset = 0): string | null {
  if (!clock || !/^\d{1,2}:\d{2}$/.test(clock.trim())) return null;
  const datePart = baseDateStr && /^\d{4}-\d{2}-\d{2}$/.test(baseDateStr)
    ? baseDateStr
    : new Date().toISOString().slice(0, 10);
  const [hh, mm] = clock.trim().split(':').map(Number);
  const d = new Date(`${datePart}T00:00:00+05:30`);
  if (Number.isNaN(d.getTime())) return null;
  d.setUTCMinutes(d.getUTCMinutes() + (dayOffset || 0) * 1440 + hh * 60 + mm);
  return d.toISOString();
}

function findStopByCode(stops: LiveStopInfo[] | undefined, code: string): LiveStopInfo | undefined {
  if (!stops || stops.length === 0) return undefined;
  const c = code.trim().toUpperCase();
  const exact = stops.find((s) => s.stationCode === c);
  if (exact) return exact;
  if (c === 'BPL') return stops.find((s) => s.stationCode === 'RKMP' || s.stationCode === 'HBJ');
  if (c === 'RKMP') return stops.find((s) => s.stationCode === 'HBJ' || s.stationCode === 'BPL');
  return undefined;
}

const DEFAULT_PREFERENCES: UserPreferences = {
  walkingSpeed: 'NORMAL',
  safetyBufferMinutes: 6,
  emergencyRequirements: {
    elderlyPassenger: false,
    travelingWithChildren: false,
    accessibilityRequired: false,
    additionalTransferMinutes: 0,
    notes: ''
  },
  notifications: {
    inAppEnabled: true,
    emailEnabled: true,
    smsEnabled: false,
    pushEnabled: true,
    cooldownMinutes: 10,
    minimumRiskAlertLevel: 'YELLOW'
  },
  privacy: {
    gpsConsentGranted: false,
    offlineCachingEnabled: true,
    autoSyncOnReconnect: true
  }
};

const DEMO_USER: UserProfile = {
  userId: 'usr_demo_01',
  name: 'Elena Vance',
  email: 'demo@fogmode.ai',
  phone: '+44 7700 900412',
  preferences: DEFAULT_PREFERENCES
};

const INITIAL_DEMO_STATE: DemoSimulationState = {
  globalApiOutage: false,
  trainOverrides: {},
  stationOverrides: {}
};

interface FogModeContextValue {
  user: UserProfile | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, phone?: string) => Promise<void>;
  demoLogin: () => Promise<void>;
  logout: () => void;
  updatePreferences: (name: string, phone: string, prefs: UserPreferences) => Promise<void>;

  journeys: JourneySnapshot[];
  selectedJourneyId: string | null;
  setSelectedJourneyId: (id: string) => void;
  selectedSnapshot: JourneySnapshot | undefined;
  stations: StationInfo[];
  location: LocationState;
  updateLocationGPS: (lat: number, lng: number) => void;
  updateLocationManual: (stationCode: string) => void;

  notifications: NotificationItem[];
  receipts: NotificationReceipt[];
  unreadCount: number;
  markNotificationRead: (id: string, read: boolean) => void;
  markAllNotificationsRead: () => void;

  demoState: DemoSimulationState;
  isOffline: boolean;
  simulatedOffline: boolean;
  setSimulatedOffline: (v: boolean) => void;
  lastSyncedAt: string;
  demoDrawerOpen: boolean;
  setDemoDrawerOpen: (v: boolean) => void;
  refreshAll: () => void;
  clearOfflineCache: () => void;

  createJourney: (payload: {
    title: string;
    emergencyOverride: UserPreferences['emergencyRequirements'];
    legs: Omit<TrainLeg, 'legId'>[];
  }) => string;
  deleteJourney: (journeyId: string) => void;
  toggleMonitoring: (journeyId: string) => void;
  recoverJourney: (journeyId: string, routeId: string) => void;

  triggerDemoRisk: (journeyId: string | undefined, severity: 'YELLOW' | 'RED') => void;
  mutateDemoTrain: (opts: {
    trainNumber: string;
    delayMinutes: number;
    cancelled: boolean;
    staleMinutesAgo: number;
  }) => void;
  mutateDemoStation: (opts: {
    stationCode: string;
    crowdLevel: CrowdLevel;
    transferOverrideMinutes: number;
  }) => void;
  setDemoOutage: (outage: boolean) => void;
  resetDemo: () => void;

  askAssistant: (message: string, journeyId?: string) => Promise<ChatMessage>;

  dataMode: DataMode;
  setDataMode: (mode: DataMode) => void;
  liveTrainStatuses: Record<string, TrainStatus>;
  liveRoutesByJourney: Record<string, AlternativeRoute[]>;
  liveQuota: LiveApiQuota | null;
  liveSyncing: boolean;
  liveError: string | null;
  syncLiveTrain: (trainNumber: string, startDay?: number, force?: boolean) => Promise<boolean>;
  syncLiveJourney: (journeyId?: string, startDay?: number) => Promise<boolean>;
  fetchLiveRoutes: (journeyId?: string, dateStr?: string) => Promise<boolean>;
  checkCustomInterchangeConnection: (opts: {
    train1No: string;
    train1StartDay: number;
    interchangeCode: string;
    train2No: string;
    train2StartDay: number;
    fetchTrain2Live: boolean;
    train2ManualDepClock?: string;
    destinationCode?: string;
    enableBrowserAlert?: boolean;
  }) => Promise<CustomInterchangeResult>;
}

const FogModeContext = createContext<FogModeContextValue | null>(null);

export function FogModeProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(DEMO_USER);
  const [rawJourneys, setRawJourneys] = useState<Journey[]>(() =>
    isDemoMode()
      ? createInitialJourneys()
      : createInitialJourneys().filter((j) => j.journeyId !== 'jrn_euro_fog_01')
  );
  const [selectedJourneyId, setSelectedJourneyId] = useState<string | null>('jrn_fogpass_in_02');
  const [demoState, setDemoState] = useState<DemoSimulationState>(INITIAL_DEMO_STATE);
  const [dataMode, setDataMode] = useState<DataMode>('DEMO');
  const [liveTrainStatuses, setLiveTrainStatuses] = useState<Record<string, TrainStatus>>(() => {
    try {
      const saved = localStorage.getItem(LIVE_IRCTC_CACHE_KEY);
      return saved ? (JSON.parse(saved).trains ?? {}) : {};
    } catch {
      return {};
    }
  });
  const [liveRoutesByJourney, setLiveRoutesByJourney] = useState<
    Record<string, AlternativeRoute[]>
  >(() => {
    try {
      const saved = localStorage.getItem(LIVE_IRCTC_CACHE_KEY);
      return saved ? (JSON.parse(saved).routes ?? {}) : {};
    } catch {
      return {};
    }
  });
  const [liveQuota, setLiveQuota] = useState<LiveApiQuota | null>(null);
  const [liveSyncing, setLiveSyncing] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [extraStations, setExtraStations] = useState<Record<string, StationInfo>>({});
  const [browserOffline, setBrowserOffline] = useState(!navigator.onLine);
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(() => new Date().toISOString());
  const [demoDrawerOpen, setDemoDrawerOpen] = useState(false);
  const [location, setLocation] = useState<LocationState>({
    consentGranted: false,
    mode: 'OFF'
  });

  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      notificationId: 'notif_init_01',
      journeyId: 'jrn_fogpass_in_02',
      title: 'FogPASS Corridor Advisory • 12002 Shatabdi (+8m)',
      message:
        'Dense winter fog detected near Agra Cantt (AGC). Connection margin to 12628 Karnataka Express remains positive (+1m) with wheelchair escort buffer active.',
      category: 'TRAIN_DELAY_DETECTED',
      channelsDelivered: ['IN_APP', 'EMAIL'],
      dedupeKey: '12002_AGC_8m',
      read: false,
      createdAt: new Date(Date.now() - 4 * 60_000).toISOString()
    }
  ]);

  const [receipts, setReceipts] = useState<NotificationReceipt[]>([
    {
      channel: 'IN_APP',
      status: 'DELIVERED',
      detail: 'WebSocket Telemetry Stream • Delivered to Command Center',
      timestamp: new Date(Date.now() - 4 * 60_000).toISOString()
    },
    {
      channel: 'EMAIL',
      status: 'DELIVERED',
      detail: 'Amazon SES Dispatch • demo@fogmode.ai',
      timestamp: new Date(Date.now() - 4 * 60_000).toISOString()
    }
  ]);

  const isOffline = browserOffline || simulatedOffline;

  useEffect(() => {
    const onOnline = () => setBrowserOffline(false);
    const onOffline = () => setBrowserOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const prefs = user?.preferences ?? DEFAULT_PREFERENCES;

  const allStations = useMemo(() => {
    const merged: Record<string, StationInfo> = {};
    for (const st of BASE_STATIONS) merged[st.stationCode] = st;
    for (const [code, st] of Object.entries(extraStations)) {
      if (!merged[code]) merged[code] = st;
    }
    return Object.values(merged);
  }, [extraStations]);

  const liveSnapshots = useMemo(() => {
    return rawJourneys.map((j) =>
      computeJourneySnapshot(
        j,
        allStations,
        prefs,
        demoState,
        dataMode === 'LIVE_IRCTC' ? liveTrainStatuses : {},
        dataMode === 'LIVE_IRCTC' ? liveRoutesByJourney[j.journeyId] ?? [] : []
      )
    );
  }, [rawJourneys, allStations, prefs, demoState, dataMode, liveTrainStatuses, liveRoutesByJourney]);

  const [cachedSnapshots, setCachedSnapshots] = useState<JourneySnapshot[] | null>(() => {
    try {
      const saved = localStorage.getItem(OFFLINE_CACHE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (!isOffline && prefs.privacy.offlineCachingEnabled) {
      try {
        localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(liveSnapshots));
        setCachedSnapshots(liveSnapshots);
      } catch {
        // ignore storage quota errors
      }
    }
  }, [liveSnapshots, isOffline, prefs.privacy.offlineCachingEnabled]);

  const journeys = useMemo(() => {
    if (isOffline && cachedSnapshots) {
      return cachedSnapshots.map((s) => ({ ...s, isOfflineSnapshot: true }));
    }
    return liveSnapshots;
  }, [isOffline, cachedSnapshots, liveSnapshots]);

  const selectedSnapshot =
    journeys.find((j) => j.journey.journeyId === selectedJourneyId) ?? journeys[0];

  const stations = useMemo(() => {
    return allStations.map((s) => {
      const ov = demoState.stationOverrides[s.stationCode];
      return ov
        ? {
            ...s,
            currentCrowdLevel: ov.crowdLevel,
            baseTransferMinutes: ov.transferOverrideMinutes,
            crowdDataSource: 'Simulated Station Override'
          }
        : s;
    });
  }, [allStations, demoState.stationOverrides]);

  const pushAlert = useCallback(
    (
      journeyId: string,
      title: string,
      message: string,
      category: NotificationItem['category'],
      dedupeKey: string
    ) => {
      const nowIso = new Date().toISOString();
      setNotifications((prev) => {
        if (prev.some((n) => n.dedupeKey === dedupeKey)) return prev;
        return [
          {
            notificationId: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            journeyId,
            title,
            message,
            category,
            channelsDelivered: [
              prefs.notifications.inAppEnabled ? 'IN_APP' : '',
              prefs.notifications.emailEnabled ? 'EMAIL' : '',
              prefs.notifications.smsEnabled ? 'SMS' : '',
              prefs.notifications.pushEnabled ? 'PUSH' : ''
            ].filter(Boolean),
            dedupeKey,
            read: false,
            createdAt: nowIso
          },
          ...prev
        ];
      });
      setReceipts((prev) => [
        {
          channel: 'IN_APP',
          status: 'DELIVERED',
          detail: title,
          timestamp: nowIso
        },
        ...(prefs.notifications.smsEnabled
          ? [
              {
                channel: 'SMS' as const,
                status: 'SIMULATED' as const,
                detail: `Amazon SNS SMS → ${user?.phone || '+44 7700 900412'}`,
                timestamp: nowIso
              }
            ]
          : []),
        ...prev
      ]);
    },
    [prefs.notifications, user?.phone]
  );

  const refreshAll = useCallback(() => {
    setLastSyncedAt(new Date().toISOString());
  }, []);

  const clearOfflineCache = useCallback(() => {
    localStorage.removeItem(OFFLINE_CACHE_KEY);
    localStorage.removeItem(LIVE_IRCTC_CACHE_KEY);
    setCachedSnapshots(null);
    setLiveTrainStatuses({});
    setLiveRoutesByJourney({});
  }, []);

  const persistLiveCache = useCallback(
    (trains: Record<string, TrainStatus>, routes: Record<string, AlternativeRoute[]>) => {
      try {
        localStorage.setItem(LIVE_IRCTC_CACHE_KEY, JSON.stringify({ trains, routes }));
      } catch {
        // ignore storage quota errors
      }
    },
    []
  );

  const syncLiveTrain = useCallback(
    async (trainNumber: string, startDay = 0, force = false): Promise<boolean> => {
      if (isOffline) {
        setLiveError('Offline Fog Mode active — cannot query IRCTC live telemetry.');
        return false;
      }
      const cleanNo = trainNumber.trim();
      if (!/^\d{4,5}$/.test(cleanNo)) {
        setLiveError(`Train "${cleanNo}" is not a 4–5 digit Indian Railways train number.`);
        return false;
      }

      setLiveSyncing(true);
      setLiveError(null);
      try {
        const res = await fetch(
          `/api/train-status?trainNo=${encodeURIComponent(cleanNo)}&startDay=${encodeURIComponent(
            String(startDay)
          )}${force ? '&force=1' : ''}`
        );
        const body = await res.json();
        if (body.quota) {
          setLiveQuota({
            ...body.quota,
            lastFetchedAt: body.fetchedAt || new Date().toISOString(),
            cached: Boolean(body.cached)
          });
        }
        if (!res.ok || !body.ok || !body.train) {
          setLiveError(body.error || `Failed to fetch train ${cleanNo}`);
          return false;
        }

        const t = body.train;
        const delayMinutes = Number(t.delayMinutes ?? 0);
        const statusObj: TrainStatus = {
          trainNumber: cleanNo,
          runningState: t.atDestination
            ? 'ARRIVED'
            : delayMinutes > 0
            ? 'DELAYED'
            : 'ON_TIME',
          delayMinutes,
          estimatedDeparture: new Date(Date.now() + delayMinutes * 60_000).toISOString(),
          estimatedArrival: new Date(Date.now() + (90 + delayMinutes) * 60_000).toISOString(),
          dataSource: delayMinutes > 0 ? 'DELAYED' : 'LIVE',
          lastUpdatedAt: body.fetchedAt || new Date().toISOString(),
          progressPercent: t.atDestination ? 95 : 58,
          liveMeta: {
            trainName: t.trainName,
            trainStartDate: t.trainStartDate,
            sourceStationCode: t.sourceStationCode,
            destinationStationCode: t.destinationStationCode,
            currentStationCode: t.currentStationCode,
            currentStationName: t.currentStationName,
            platform: t.platform,
            statusAsOf: t.statusAsOf,
            dataFrom: t.dataFrom,
            aheadDistanceText: t.aheadDistanceText,
            advisoryMessage: t.advisoryMessage,
            stops: t.stops
          }
        };

        if (Array.isArray(t.stops)) {
          setExtraStations((prev) => {
            const next = { ...prev };
            for (const s of t.stops as LiveStopInfo[]) {
              if (!s.stationCode || next[s.stationCode]) continue;
              next[s.stationCode] = {
                stationCode: s.stationCode,
                name: s.stationName || s.stationCode,
                city: s.stationName || s.stationCode,
                country: 'IN',
                baseTransferMinutes: 10,
                currentCrowdLevel: 'MODERATE',
                crowdDataSource: 'IRCTC Live Stop Directory',
                accessibilityNotes: 'Verify platform lifts & foot-over-bridge ramps at concourse',
                railwayAssistancePhone: '139 (RailMadad)',
                lat: s.lat ?? 25.0,
                lng: s.lng ?? 78.0
              };
            }
            return next;
          });
        }

        setLiveTrainStatuses((prev) => {
          const next = { ...prev, [cleanNo]: statusObj };
          persistLiveCache(next, liveRoutesByJourney);
          return next;
        });
        setDataMode('LIVE_IRCTC');
        setLastSyncedAt(new Date().toISOString());

        if (delayMinutes > 0) {
          pushAlert(
            selectedJourneyId ?? rawJourneys[0]?.journeyId ?? 'jrn_fogpass_in_02',
            `IRCTC Live Telemetry • ${cleanNo} (+${delayMinutes}m)`,
            `${t.trainName || cleanNo} reported at ${
              t.currentStationName || t.currentStationCode || 'en-route'
            } (Plat ${t.platform || 'TBD'}) with +${delayMinutes}m delay via ${
              t.dataFrom || 'IRCTC'
            }.`,
            delayMinutes >= 20 ? 'CONNECTION_LIKELY_MISSED' : 'CONNECTION_RISK_DETECTED',
            `live_${cleanNo}_${delayMinutes}`
          );
        }
        return true;
      } catch (err) {
        setLiveError(err instanceof Error ? err.message : 'Network error calling /api/train-status');
        return false;
      } finally {
        setLiveSyncing(false);
      }
    },
    [isOffline, liveRoutesByJourney, persistLiveCache, pushAlert, rawJourneys, selectedJourneyId]
  );

  const syncLiveJourney = useCallback(
    async (journeyId?: string, startDay = 0): Promise<boolean> => {
      const target =
        rawJourneys.find((j) => j.journeyId === (journeyId ?? selectedJourneyId)) ?? rawJourneys[0];
      if (!target) return false;
      const leg = target.legs.find((l) => /^\d{4,5}$/.test(l.trainNumber.trim()));
      if (!leg) {
        setLiveError('Selected journey has no 4–5 digit Indian Railways train number.');
        return false;
      }
      return await syncLiveTrain(leg.trainNumber, startDay, false);
    },
    [rawJourneys, selectedJourneyId, syncLiveTrain]
  );

  const fetchLiveRoutes = useCallback(
    async (journeyId?: string, dateStr?: string): Promise<boolean> => {
      if (isOffline) {
        setLiveError('Offline Fog Mode active — cannot search live IRCTC routes.');
        return false;
      }
      const target =
        rawJourneys.find((j) => j.journeyId === (journeyId ?? selectedJourneyId)) ?? rawJourneys[0];
      if (!target || target.legs.length === 0) return false;

      const from = target.legs[0].originStationCode;
      const to = target.legs[target.legs.length - 1].destinationStationCode;
      const date = dateStr || new Date().toISOString().slice(0, 10);

      setLiveSyncing(true);
      setLiveError(null);
      try {
        const res = await fetch(
          `/api/routes-between?from=${encodeURIComponent(from)}&to=${encodeURIComponent(
            to
          )}&date=${encodeURIComponent(date)}`
        );
        const body = await res.json();
        if (body.quota) {
          setLiveQuota({
            ...body.quota,
            lastFetchedAt: body.fetchedAt || new Date().toISOString(),
            cached: Boolean(body.cached)
          });
        }
        if (!res.ok || !body.ok || !Array.isArray(body.routes)) {
          setLiveError(body.error || 'Unable to fetch trains between stations');
          return false;
        }
        setLiveRoutesByJourney((prev) => {
          const next = { ...prev, [target.journeyId]: body.routes };
          persistLiveCache(liveTrainStatuses, next);
          return next;
        });
        setDataMode('LIVE_IRCTC');
        setLastSyncedAt(new Date().toISOString());
        return true;
      } catch (err) {
        setLiveError(err instanceof Error ? err.message : 'Network error calling /api/routes-between');
        return false;
      } finally {
        setLiveSyncing(false);
      }
    },
    [isOffline, liveTrainStatuses, persistLiveCache, rawJourneys, selectedJourneyId]
  );

  const checkCustomInterchangeConnection = useCallback(
    async (opts: {
      train1No: string;
      train1StartDay: number;
      interchangeCode: string;
      train2No: string;
      train2StartDay: number;
      fetchTrain2Live: boolean;
      train2ManualDepClock?: string;
      destinationCode?: string;
      enableBrowserAlert?: boolean;
    }): Promise<CustomInterchangeResult> => {
      const t1 = opts.train1No.trim();
      const t2 = opts.train2No.trim();
      const ic = opts.interchangeCode.trim().toUpperCase();
      const failResult = (error: string): CustomInterchangeResult => ({
        ok: false,
        error,
        train1Number: t1,
        train1Name: t1,
        train1DelayMinutes: 0,
        train1CurrentStation: '',
        interchangeCode: ic,
        interchangeName: ic,
        interchangeDelayMinutes: 0,
        train2Number: t2,
        train2Name: t2,
        train2DelayMinutes: 0,
        availableConnectionMinutes: 0,
        requiredTransferMinutes: 0,
        remainingBufferMinutes: 0,
        riskLevel: 'RED',
        alertMessage: error
      });

      if (isOffline) return failResult('Offline Fog Mode active — go online to query real-time IRCTC.');
      if (!/^\d{4,5}$/.test(t1)) return failResult('Enter a valid 4–5 digit First Train Number (e.g. 12002).');
      if (!/^[A-Z]{2,5}$/.test(ic)) return failResult('Enter a valid Interchange Station Code (e.g. AGC, VGLJ, CNB).');
      if (!/^\d{4,5}$/.test(t2)) return failResult('Enter a valid 4–5 digit Connecting Train Number (e.g. 12628).');

      setLiveSyncing(true);
      setLiveError(null);
      try {
        const fetchStatus = async (trainNo: string, startDay: number) => {
          const res = await fetch(
            `/api/train-status?trainNo=${encodeURIComponent(trainNo)}&startDay=${encodeURIComponent(
              String(startDay)
            )}`
          );
          const body = await res.json();
          if (body.quota) {
            setLiveQuota({
              ...body.quota,
              lastFetchedAt: body.fetchedAt || new Date().toISOString(),
              cached: Boolean(body.cached)
            });
          }
          if (!res.ok || !body.ok || !body.train) {
            throw new Error(body.error || `Could not fetch live status for train ${trainNo}`);
          }
          return body;
        };

        const b1 = await fetchStatus(t1, opts.train1StartDay);
        const tr1 = b1.train;
        const stops1: LiveStopInfo[] = Array.isArray(tr1.stops) ? tr1.stops : [];
        const icStop1 = findStopByCode(stops1, ic);
        const originStop1 = stops1[0];
        const t1OverallDelay = Number(tr1.delayMinutes ?? 0);
        const t1DelayAtIc = icStop1 ? Number(icStop1.delayMinutes ?? t1OverallDelay) : t1OverallDelay;

        const baseDate1: string = tr1.trainStartDate || new Date().toISOString().slice(0, 10);
        const leg1OriginCode = originStop1?.stationCode || tr1.sourceStationCode || 'NDLS';
        const leg1OriginName = originStop1?.stationName || leg1OriginCode;
        const leg1IcName = icStop1?.stationName || ic;
        const leg1SchedDep =
          istDateClockToIso(originStop1?.std || originStop1?.sta, baseDate1, originStop1?.day || 0) ??
          new Date(Date.now() - 60 * 60_000).toISOString();
        const leg1SchedArr =
          istDateClockToIso(icStop1?.sta || tr1.curStnSta, baseDate1, icStop1?.day || 0) ??
          new Date(Date.now() + 60 * 60_000).toISOString();
        const leg1EstDep =
          istDateClockToIso(originStop1?.etd || originStop1?.eta, baseDate1, originStop1?.day || 0) ??
          new Date(new Date(leg1SchedDep).getTime() + t1OverallDelay * 60_000).toISOString();
        const leg1EstArr =
          istDateClockToIso(icStop1?.eta || tr1.eta, baseDate1, icStop1?.day || 0) ??
          new Date(new Date(leg1SchedArr).getTime() + t1DelayAtIc * 60_000).toISOString();

        let b2: any = null;
        if (opts.fetchTrain2Live) {
          b2 = await fetchStatus(t2, opts.train2StartDay);
        }

        const tr2 = b2?.train;
        const stops2: LiveStopInfo[] = Array.isArray(tr2?.stops) ? tr2.stops : [];
        const icStop2 = findStopByCode(stops2, ic);
        const destStop2 =
          (opts.destinationCode ? findStopByCode(stops2, opts.destinationCode) : undefined) ||
          stops2[stops2.length - 1];

        const t2DelayAtIc = icStop2
          ? Number(icStop2.departureDelayMinutes ?? icStop2.delayMinutes ?? tr2?.delayMinutes ?? 0)
          : Number(tr2?.delayMinutes ?? 0);

        const icArrDateStr = leg1SchedArr.slice(0, 10);
        const baseDate2: string = tr2?.trainStartDate || icArrDateStr;
        const manualClock = opts.train2ManualDepClock?.trim();

        let leg2SchedDep =
          istDateClockToIso(icStop2?.std || icStop2?.sta, baseDate2, icStop2?.day || 0) ??
          (manualClock ? istDateClockToIso(manualClock, icArrDateStr, 0) : null) ??
          new Date(new Date(leg1SchedArr).getTime() + 28 * 60_000).toISOString();

        // If manual clock falls before Train 1 scheduled arrival (cross-midnight train), roll +1 day
        if (manualClock && !icStop2) {
          const ms2 = new Date(leg2SchedDep).getTime();
          const ms1 = new Date(leg1SchedArr).getTime();
          if (ms2 < ms1 - 60 * 60_000) {
            leg2SchedDep = new Date(ms2 + 24 * 3600_000).toISOString();
          }
        }

        const leg2EstDep =
          istDateClockToIso(icStop2?.etd || icStop2?.eta, baseDate2, icStop2?.day || 0) ??
          new Date(new Date(leg2SchedDep).getTime() + t2DelayAtIc * 60_000).toISOString();

        const leg2DestCode =
          opts.destinationCode?.trim().toUpperCase() ||
          destStop2?.stationCode ||
          tr2?.destinationStationCode ||
          'DEST';
        const leg2DestName = destStop2?.stationName || leg2DestCode;
        const leg2SchedArr =
          istDateClockToIso(destStop2?.sta, baseDate2, destStop2?.day || 0) ??
          new Date(new Date(leg2SchedDep).getTime() + 180 * 60_000).toISOString();
        const leg2EstArr =
          istDateClockToIso(destStop2?.eta, baseDate2, destStop2?.day || 0) ??
          new Date(new Date(leg2SchedArr).getTime() + t2DelayAtIc * 60_000).toISOString();

        const registeredStations: Record<string, StationInfo> = {};
        for (const s of [...stops1, ...stops2]) {
          if (!s.stationCode) continue;
          registeredStations[s.stationCode] = {
            stationCode: s.stationCode,
            name: s.stationName || s.stationCode,
            city: s.stationName || s.stationCode,
            country: 'IN',
            baseTransferMinutes: 10,
            currentCrowdLevel: 'MODERATE',
            crowdDataSource: 'IRCTC Live Stop Telemetry',
            accessibilityNotes: 'Check platform lifts & foot-over-bridge ramps at interchange',
            railwayAssistancePhone: '139 (RailMadad)',
            lat: s.lat ?? 25.0,
            lng: s.lng ?? 78.0
          };
        }
        setExtraStations((prev) => ({ ...registeredStations, ...prev }));

        const status1: TrainStatus = {
          trainNumber: t1,
          runningState: tr1.atDestination ? 'ARRIVED' : t1DelayAtIc > 0 ? 'DELAYED' : 'ON_TIME',
          delayMinutes: t1DelayAtIc,
          estimatedDeparture: leg1EstDep,
          estimatedArrival: leg1EstArr,
          dataSource: t1DelayAtIc > 0 ? 'DELAYED' : 'LIVE',
          lastUpdatedAt: b1.fetchedAt || new Date().toISOString(),
          progressPercent: 58,
          useExactLiveTimes: true,
          liveMeta: {
            trainName: tr1.trainName,
            trainStartDate: tr1.trainStartDate,
            sourceStationCode: tr1.sourceStationCode,
            destinationStationCode: tr1.destinationStationCode,
            currentStationCode: tr1.currentStationCode,
            currentStationName: tr1.currentStationName,
            platform: icStop1?.platform || tr1.platform,
            statusAsOf: tr1.statusAsOf,
            dataFrom: tr1.dataFrom,
            aheadDistanceText: tr1.aheadDistanceText,
            advisoryMessage: tr1.advisoryMessage,
            stops: stops1
          }
        };

        const status2: TrainStatus = {
          trainNumber: t2,
          runningState: tr2?.atDestination ? 'ARRIVED' : t2DelayAtIc > 0 ? 'DELAYED' : 'ON_TIME',
          delayMinutes: t2DelayAtIc,
          estimatedDeparture: leg2EstDep,
          estimatedArrival: leg2EstArr,
          dataSource: opts.fetchTrain2Live ? (t2DelayAtIc > 0 ? 'DELAYED' : 'LIVE') : 'ESTIMATED',
          lastUpdatedAt: b2?.fetchedAt || new Date().toISOString(),
          progressPercent: 18,
          useExactLiveTimes: true,
          liveMeta: tr2
            ? {
                trainName: tr2.trainName,
                trainStartDate: tr2.trainStartDate,
                sourceStationCode: tr2.sourceStationCode,
                destinationStationCode: tr2.destinationStationCode,
                currentStationCode: tr2.currentStationCode,
                currentStationName: tr2.currentStationName,
                platform: icStop2?.platform || tr2.platform,
                statusAsOf: tr2.statusAsOf,
                dataFrom: tr2.dataFrom,
                stops: stops2
              }
            : undefined
        };

        const updatedLiveMap = { ...liveTrainStatuses, [t1]: status1, [t2]: status2 };
        setLiveTrainStatuses(updatedLiveMap);
        persistLiveCache(updatedLiveMap, liveRoutesByJourney);
        setDataMode('LIVE_IRCTC');
        setLastSyncedAt(new Date().toISOString());

        const journeyId = `jrn_live_${t1}_${ic}_${t2}`;
        const customJourney: Journey = {
          journeyId,
          title: `${t1} → ${ic} → ${t2} (${leg1OriginCode} to ${leg2DestCode})`,
          status: 'ACTIVE',
          monitoringEnabled: true,
          overallRiskLevel: 'GREEN',
          emergencyOverride: prefs.emergencyRequirements,
          legs: [
            {
              legId: `leg_${t1}_${Date.now()}`,
              sequence: 0,
              trainNumber: t1,
              trainName: tr1.trainName || `Train ${t1}`,
              originStationCode: leg1OriginCode,
              originStationName: leg1OriginName,
              destinationStationCode: ic,
              destinationStationName: leg1IcName,
              scheduledDeparture: leg1SchedDep,
              scheduledArrival: leg1SchedArr,
              departurePlatform: originStop1?.platform || '1',
              arrivalPlatform: icStop1?.platform || tr1.platform || 'TBD'
            },
            {
              legId: `leg_${t2}_${Date.now() + 1}`,
              sequence: 1,
              trainNumber: t2,
              trainName: tr2?.trainName || `Connecting Train ${t2}`,
              originStationCode: ic,
              originStationName: leg1IcName,
              destinationStationCode: leg2DestCode,
              destinationStationName: leg2DestName,
              scheduledDeparture: leg2SchedDep,
              scheduledArrival: leg2EstArr,
              departurePlatform: icStop2?.platform || tr2?.platform || 'TBD',
              arrivalPlatform: destStop2?.platform || '1'
            }
          ]
        };

        setRawJourneys((prev) => [customJourney, ...prev.filter((j) => j.journeyId !== journeyId)]);
        setSelectedJourneyId(journeyId);

        const mergedStationsList = [...allStations, ...Object.values(registeredStations)];
        const snap = computeJourneySnapshot(
          customJourney,
          mergedStationsList,
          prefs,
          demoState,
          updatedLiveMap,
          []
        );
        const assess = snap.riskAssessments[0];
        const avail = assess?.availableConnectionMinutes ?? 0;
        const reqMin = assess?.requiredTransferMinutes ?? 10;
        const rem = assess?.remainingBufferMinutes ?? 0;
        const risk = snap.journey.overallRiskLevel;

        const etaClockStr =
          icStop1?.eta ||
          new Date(leg1EstArr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const staClockStr =
          icStop1?.sta ||
          new Date(leg1SchedArr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const etdClockStr =
          icStop2?.etd ||
          manualClock ||
          new Date(leg2EstDep).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const stdClockStr =
          icStop2?.std ||
          manualClock ||
          new Date(leg2SchedDep).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        const alertTitle =
          risk === 'RED'
            ? `ALERT: Likely Missed Connection at ${ic} • ${t1} (+${t1DelayAtIc}m)`
            : risk === 'YELLOW' || risk === 'ORANGE'
            ? `Connection Risk Alert at ${ic} • ${t1} (+${t1DelayAtIc}m)`
            : `Connection Safe at ${ic} • ${t1} → ${t2} (+${rem}m buffer)`;

        const alertMessage = `${tr1.trainName || t1} is ${
          t1DelayAtIc > 0 ? `+${t1DelayAtIc} min delayed` : 'on time'
        } and expected to reach ${leg1IcName} (${ic}) around ${etaClockStr} (Scheduled ${staClockStr}). Connecting ${t2} departs at ${etdClockStr} — ${
          rem >= 0 ? `+${rem} min spare safety margin.` : `${Math.abs(rem)} min SHORT of safe transfer!`
        }`;

        pushAlert(
          journeyId,
          alertTitle,
          alertMessage,
          risk === 'RED'
            ? 'CONNECTION_LIKELY_MISSED'
            : risk === 'ORANGE'
            ? 'HIGH_RISK_WARNING'
            : t1DelayAtIc > 0
            ? 'CONNECTION_RISK_DETECTED'
            : 'ALTERNATIVE_ROUTE_AVAILABLE',
          `custom_${t1}_${ic}_${t2}_${t1DelayAtIc}_${Date.now()}`
        );

        if (opts.enableBrowserAlert && typeof window !== 'undefined' && 'Notification' in window) {
          if (Notification.permission === 'granted') {
            void notifyUser(alertTitle, alertMessage, 'fog-mode-connection');
          } else if (Notification.permission === 'default') {
            void Notification.requestPermission().then((perm) => {
              if (perm === 'granted') {
                void notifyUser(alertTitle, alertMessage, 'fog-mode-connection');
              }
            });
          }
        }

        return {
          ok: true,
          journeyId,
          cached: Boolean(b1.cached),
          train1Number: t1,
          train1Name: tr1.trainName || `Train ${t1}`,
          train1DelayMinutes: t1DelayAtIc,
          train1CurrentStation: `${tr1.currentStationName || tr1.currentStationCode || 'En route'}`,
          train1StatusAsOf: tr1.statusAsOf,
          interchangeCode: ic,
          interchangeName: leg1IcName,
          interchangeStaClock: staClockStr,
          interchangeEtaClock: etaClockStr,
          interchangePlatform: icStop1?.platform || tr1.platform,
          interchangeDelayMinutes: t1DelayAtIc,
          train2Number: t2,
          train2Name: tr2?.trainName || `Train ${t2}`,
          train2DelayMinutes: t2DelayAtIc,
          train2StdClock: stdClockStr,
          train2EtdClock: etdClockStr,
          train2Platform: icStop2?.platform || tr2?.platform,
          availableConnectionMinutes: avail,
          requiredTransferMinutes: reqMin,
          remainingBufferMinutes: rem,
          riskLevel: risk,
          alertMessage,
          stops: stops1,
          provider: b1.provider || tr1.dataFrom,
          fetchedAt: b1.fetchedAt,
          stale: Boolean(b1.stale),
          destinationCode: leg2DestCode !== 'DEST' ? leg2DestCode : undefined,
          destinationName: leg2DestName,
          interchangeEtaIso: leg1EstArr,
          train2DepIso: leg2EstDep,
          train1Cancelled: Boolean(tr1.cancelled || /cancel/i.test(String(tr1.statusAsOf || '')))
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to check connection';
        setLiveError(msg);
        return failResult(msg);
      } finally {
        setLiveSyncing(false);
      }
    },
    [
      allStations,
      demoState,
      isOffline,
      liveRoutesByJourney,
      liveTrainStatuses,
      persistLiveCache,
      prefs,
      pushAlert
    ]
  );

  const login = useCallback(async (email: string, _password: string) => {
    setUser({
      ...DEMO_USER,
      email,
      name: email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    });
  }, []);

  const register = useCallback(
    async (name: string, email: string, _password: string, phone?: string) => {
      setUser({
        ...DEMO_USER,
        userId: `usr_${Date.now()}`,
        name,
        email,
        phone
      });
    },
    []
  );

  const demoLogin = useCallback(async () => {
    setUser(DEMO_USER);
  }, []);

  const logout = useCallback(() => {
    setUser(null);
  }, []);

  const updatePreferences = useCallback(
    async (name: string, phone: string, newPrefs: UserPreferences) => {
      setUser((prev) =>
        prev
          ? {
              ...prev,
              name,
              phone,
              preferences: newPrefs
            }
          : null
      );
      setLastSyncedAt(new Date().toISOString());
    },
    []
  );

  const updateLocationGPS = useCallback(
    (lat: number, lng: number) => {
      let nearest = BASE_STATIONS[1];
      let minDist = Infinity;
      for (const st of BASE_STATIONS) {
        const d = Math.hypot(st.lat - lat, st.lng - lng);
        if (d < minDist) {
          minDist = d;
          nearest = st;
        }
      }
      const meters = Math.max(120, Math.min(4800, Math.round(minDist * 111_000)));
      setLocation({
        consentGranted: true,
        mode: 'GPS',
        nearestStationCode: nearest.stationCode,
        distanceToStationMeters: meters,
        estimatedWalkToStationMinutes: Math.max(2, Math.round(meters / 75))
      });
      refreshAll();
    },
    [refreshAll]
  );

  const updateLocationManual = useCallback(
    (stationCode: string) => {
      setLocation({
        consentGranted: false,
        mode: 'MANUAL',
        nearestStationCode: stationCode,
        distanceToStationMeters: 340,
        estimatedWalkToStationMinutes: 5
      });
      refreshAll();
    },
    [refreshAll]
  );

  const markNotificationRead = useCallback((id: string, read: boolean) => {
    setNotifications((prev) =>
      prev.map((n) => (n.notificationId === id ? { ...n, read } : n))
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const createJourney = useCallback(
    (payload: {
      title: string;
      emergencyOverride: UserPreferences['emergencyRequirements'];
      legs: Omit<TrainLeg, 'legId'>[];
    }) => {
      const journeyId = `jrn_${Date.now()}`;
      const newJourney: Journey = {
        journeyId,
        title: payload.title,
        status: 'ACTIVE',
        monitoringEnabled: true,
        overallRiskLevel: 'GREEN',
        emergencyOverride: payload.emergencyOverride,
        legs: payload.legs.map((l, idx) => ({
          ...l,
          legId: `leg_${journeyId}_${idx}`
        }))
      };
      setRawJourneys((prev) => [newJourney, ...prev]);
      setSelectedJourneyId(journeyId);
      setLastSyncedAt(new Date().toISOString());
      return journeyId;
    },
    []
  );

  const deleteJourney = useCallback((journeyId: string) => {
    setRawJourneys((prev) => prev.filter((j) => j.journeyId !== journeyId));
  }, []);

  const toggleMonitoring = useCallback((journeyId: string) => {
    setRawJourneys((prev) =>
      prev.map((j) =>
        j.journeyId === journeyId
          ? { ...j, monitoringEnabled: !j.monitoringEnabled }
          : j
      )
    );
  }, []);

  const recoverJourney = useCallback(
    (journeyId: string, routeId: string) => {
      const snap = liveSnapshots.find((s) => s.journey.journeyId === journeyId);
      const route = snap?.alternativeRoutes.find((r) => r.routeId === routeId);
      if (!route) return;

      setRawJourneys((prev) =>
        prev.map((j) =>
          j.journeyId === journeyId
            ? {
                ...j,
                status: 'RECOVERED',
                legs: route.legs.map((l, idx) => ({ ...l, sequence: idx }))
              }
            : j
        )
      );

      // Clear any simulated delays on replaced legs
      setDemoState((prev) => {
        const nextOverrides = { ...prev.trainOverrides };
        for (const l of snap?.journey.legs ?? []) {
          delete nextOverrides[l.trainNumber];
        }
        return { ...prev, trainOverrides: nextOverrides };
      });

      pushAlert(
        journeyId,
        `Journey Recovered • ${route.legs.map((l) => l.trainNumber).join(' → ')}`,
        `Itinerary updated to recommended recovery route (${route.recommendationScore}/100). Live monitoring resumed.`,
        'JOURNEY_RECOVERED',
        `recovered_${journeyId}_${routeId}`
      );
      setLastSyncedAt(new Date().toISOString());
    },
    [liveSnapshots, pushAlert]
  );

  const triggerDemoRisk = useCallback(
    (journeyId: string | undefined, severity: 'YELLOW' | 'RED') => {
      const target =
        rawJourneys.find((j) => j.journeyId === journeyId) ?? rawJourneys[0];
      if (!target || target.legs.length === 0) return;
      const firstTrain = target.legs[0].trainNumber;
      const delay = severity === 'YELLOW' ? 14 : 32;

      setDemoState((prev) => ({
        ...prev,
        trainOverrides: {
          ...prev.trainOverrides,
          [firstTrain]: {
            delayMinutes: delay,
            cancelled: false,
            staleMinutesAgo: 0
          }
        }
      }));

      pushAlert(
        target.journeyId,
        severity === 'YELLOW'
          ? `YELLOW Connection Risk • ${firstTrain} (+${delay}m)`
          : `RED Missed Connection Alert • ${firstTrain} (+${delay}m)`,
        severity === 'YELLOW'
          ? `Inbound ${firstTrain} delayed +${delay}m. Connection margin compressed—recovery options pre-staged.`
          : `Inbound ${firstTrain} delayed +${delay}m. Connecting train cannot be reached safely. Tap Recovery Routes for 1-click rebooking.`,
        severity === 'YELLOW' ? 'CONNECTION_RISK_DETECTED' : 'CONNECTION_LIKELY_MISSED',
        `risk_${firstTrain}_${severity}_${Date.now()}`
      );
      setLastSyncedAt(new Date().toISOString());
    },
    [rawJourneys, pushAlert]
  );

  const mutateDemoTrain = useCallback(
    (opts: {
      trainNumber: string;
      delayMinutes: number;
      cancelled: boolean;
      staleMinutesAgo: number;
    }) => {
      setDemoState((prev) => ({
        ...prev,
        trainOverrides: {
          ...prev.trainOverrides,
          [opts.trainNumber]: {
            delayMinutes: opts.delayMinutes,
            cancelled: opts.cancelled,
            staleMinutesAgo: opts.staleMinutesAgo
          }
        }
      }));

      if (opts.cancelled || opts.delayMinutes >= 10) {
        pushAlert(
          selectedJourneyId ?? rawJourneys[0]?.journeyId ?? 'jrn_euro_fog_01',
          opts.cancelled
            ? `Service Cancelled • ${opts.trainNumber}`
            : `Delay Injected • ${opts.trainNumber} (+${opts.delayMinutes}m)`,
          opts.cancelled
            ? `Train ${opts.trainNumber} marked CANCELLED in live telemetry. Alternative routes computed.`
            : `Train ${opts.trainNumber} delay updated to +${opts.delayMinutes}m (feed age: ${opts.staleMinutesAgo}m).`,
          opts.cancelled ? 'CONNECTION_LIKELY_MISSED' : 'HIGH_RISK_WARNING',
          `mut_${opts.trainNumber}_${opts.delayMinutes}_${opts.cancelled}_${Date.now()}`
        );
      }
      setLastSyncedAt(new Date().toISOString());
    },
    [pushAlert, rawJourneys, selectedJourneyId]
  );

  const mutateDemoStation = useCallback(
    (opts: {
      stationCode: string;
      crowdLevel: CrowdLevel;
      transferOverrideMinutes: number;
    }) => {
      setDemoState((prev) => ({
        ...prev,
        stationOverrides: {
          ...prev.stationOverrides,
          [opts.stationCode]: {
            crowdLevel: opts.crowdLevel,
            transferOverrideMinutes: opts.transferOverrideMinutes
          }
        }
      }));
      setLastSyncedAt(new Date().toISOString());
    },
    []
  );

  const setDemoOutage = useCallback((outage: boolean) => {
    setDemoState((prev) => ({
      ...prev,
      globalApiOutage: outage
    }));
    setLastSyncedAt(new Date().toISOString());
  }, []);

  const resetDemo = useCallback(() => {
    setDemoState(INITIAL_DEMO_STATE);
    setRawJourneys(createInitialJourneys());
    setLastSyncedAt(new Date().toISOString());
  }, []);

  const askAssistant = useCallback(
    async (message: string, journeyId?: string): Promise<ChatMessage> => {
      await new Promise((r) => setTimeout(r, 420));
      const snap =
        journeys.find((j) => j.journey.journeyId === (journeyId ?? selectedJourneyId)) ??
        journeys[0];

      if (!snap) {
        return {
          id: `ast_${Date.now()}`,
          role: 'assistant',
          content:
            'No active journey is selected yet. Build a multi-train itinerary to inspect live risk margins and recovery options.',
          timestamp: new Date().toISOString(),
          providerUsed: 'DETERMINISTIC_FALLBACK',
          suggestedActions: [{ label: 'Build Journey', route: '/journeys/new' }]
        };
      }

      const assessment = snap.riskAssessments[0];
      const lower = message.toLowerCase();
      const topAlt = snap.alternativeRoutes[0];

      if (isOffline) {
        return {
          id: `ast_${Date.now()}`,
          role: 'assistant',
          content: assessment
            ? `[Offline Fog Mode] Cached telemetry (${new Date(
                snap.syncedAt
              ).toLocaleTimeString()}): ${assessment.fromTrainNumber} → ${
                assessment.toTrainNumber
              } at ${assessment.interchangeStationName} is ${
                assessment.riskLevel
              } with ${assessment.remainingBufferMinutes}m spare margin.`
            : '[Offline Fog Mode] Serving cached itinerary snapshot.',
          timestamp: new Date().toISOString(),
          providerUsed: 'DETERMINISTIC_FALLBACK'
        };
      }

      if (lower.includes('route') || lower.includes('alternative') || lower.includes('what should i do')) {
        if (snap.alternativeRoutes.length === 0) {
          return {
            id: `ast_${Date.now()}`,
            role: 'assistant',
            content: `Your connection ${assessment?.fromTrainNumber} → ${assessment?.toTrainNumber} at ${assessment?.interchangeStationName} is currently GREEN with +${assessment?.remainingBufferMinutes}m spare safety margin. Stay on your primary itinerary—if a delay develops, I will stage recovery routes automatically.`,
            timestamp: new Date().toISOString(),
            providerUsed: 'BEDROCK',
            suggestedActions: [
              { label: 'Inspect Risk Math', route: '/risk-analysis' },
              { label: 'Live Monitor', route: `/journeys/${snap.journey.journeyId}` }
            ]
          };
        }
        return {
          id: `ast_${Date.now()}`,
          role: 'assistant',
          content: `Risk is ${snap.journey.overallRiskLevel} (${assessment?.explanation}). I recommend adopting ${topAlt.legs
            .map((l) => l.trainNumber)
            .join(' → ')} (Score ${topAlt.recommendationScore}/100): ${
            topAlt.recommendationReason
          }`,
          timestamp: new Date().toISOString(),
          providerUsed: 'BEDROCK',
          suggestedActions: [{ label: 'Adopt Recovery Route', route: '/routes' }]
        };
      }

      if (lower.includes('transfer') || lower.includes('time') || lower.includes('buffer')) {
        return {
          id: `ast_${Date.now()}`,
          role: 'assistant',
          content: assessment
            ? `At ${assessment.interchangeStationName} (${assessment.interchangeStationCode}), you have ${assessment.availableConnectionMinutes}m between trains. Required platform transfer is ${assessment.requiredTransferMinutes}m plus a ${assessment.safetyBufferMinutes}m hysteresis buffer, leaving ${assessment.remainingBufferMinutes}m spare margin (Miss Probability: ${assessment.missProbability}%).`
            : 'Transfer telemetry is active for all legs.',
          timestamp: new Date().toISOString(),
          providerUsed: 'BEDROCK',
          suggestedActions: [{ label: 'View Factor Breakdown', route: '/risk-analysis' }]
        };
      }

      return {
        id: `ast_${Date.now()}`,
        role: 'assistant',
        content: assessment
          ? `Live Journey Telemetry (${snap.journey.title}): Overall status is ${snap.journey.overallRiskLevel}. ${assessment.explanation} Confidence: ${assessment.confidenceLevel} (±${assessment.uncertaintyMinutes}m uncertainty).`
          : `Journey "${snap.journey.title}" is actively monitored.`,
        timestamp: new Date().toISOString(),
        providerUsed: 'BEDROCK',
        suggestedActions:
          snap.alternativeRoutes.length > 0
            ? [{ label: 'View Recovery Routes', route: '/routes' }]
            : [{ label: 'Open Live Monitor', route: `/journeys/${snap.journey.journeyId}` }]
      };
    },
    [journeys, selectedJourneyId, isOffline]
  );

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <FogModeContext.Provider
      value={{
        user,
        login,
        register,
        demoLogin,
        logout,
        updatePreferences,
        journeys,
        selectedJourneyId,
        setSelectedJourneyId,
        selectedSnapshot,
        stations,
        location,
        updateLocationGPS,
        updateLocationManual,
        notifications,
        receipts,
        unreadCount,
        markNotificationRead,
        markAllNotificationsRead,
        demoState,
        isOffline,
        simulatedOffline,
        setSimulatedOffline,
        lastSyncedAt,
        demoDrawerOpen,
        setDemoDrawerOpen,
        refreshAll,
        clearOfflineCache,
        createJourney,
        deleteJourney,
        toggleMonitoring,
        recoverJourney,
        triggerDemoRisk,
        mutateDemoTrain,
        mutateDemoStation,
        setDemoOutage,
        resetDemo,
        askAssistant,
        dataMode,
        setDataMode,
        liveTrainStatuses,
        liveRoutesByJourney,
        liveQuota,
        liveSyncing,
        liveError,
        syncLiveTrain,
        syncLiveJourney,
        fetchLiveRoutes,
        checkCustomInterchangeConnection
      }}
    >
      {children}
    </FogModeContext.Provider>
  );
}

export function useFogMode() {
  const ctx = useContext(FogModeContext);
  if (!ctx) throw new Error('useFogMode must be used inside FogModeProvider');
  return ctx;
}
