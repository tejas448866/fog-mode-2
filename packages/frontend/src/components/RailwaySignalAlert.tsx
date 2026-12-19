import React, { useCallback, useEffect, useRef, useState } from 'react';
import { NotificationRecord, RiskLevel } from '@fogmode/shared';
import { Sparkles, Volume2, VolumeX, X } from 'lucide-react';

const SIGNAL_COLORS: Record<RiskLevel | 'INFO', string> = {
  GREEN: '#6B8C52',
  YELLOW: '#D5851F',
  ORANGE: '#C86428',
  RED: '#B83B3B',
  INFO: '#567540',
};

/**
 * Deterministic Smart Alert Prioritisation derived purely from real NotificationRecord fields.
 */
export interface AlertPriorityInfo {
  tier: 'P1' | 'P2' | 'P3' | 'P4';
  label: 'CRITICAL' | 'WARNING' | 'CAUTION' | 'INFO';
  score: number;
  badgeClass: string;
  accentHex: string;
}

export function getAlertPriority(n: NotificationRecord): AlertPriorityInfo {
  const severityScore: Record<RiskLevel | 'INFO', number> = {
    RED: 90,
    ORANGE: 70,
    YELLOW: 48,
    GREEN: 20,
    INFO: 15,
  };
  const categoryBonus: Record<string, number> = {
    CONNECTION_LIKELY_MISSED: 18,
    HIGH_RISK_WARNING: 14,
    ALTERNATIVE_ROUTE_AVAILABLE: 10,
    CONNECTION_RISK_DETECTED: 8,
    TRAIN_DELAY_DETECTED: 6,
    JOURNEY_RECOVERED: 4,
    UPDATED_JOURNEY_INFO: 2,
    MONITORING_STARTED: 0,
  };

  const score =
    (severityScore[n.severity] ?? 15) +
    (categoryBonus[n.category] ?? 0) +
    (n.read ? 0 : 12);

  if (n.severity === 'RED' || score >= 95) {
    return {
      tier: 'P1',
      label: 'CRITICAL',
      score,
      badgeClass: 'bg-[#FBEAEA] text-[#8E2626] border-[#B83B3B]/45',
      accentHex: '#B83B3B',
    };
  }
  if (n.severity === 'ORANGE' || score >= 72) {
    return {
      tier: 'P2',
      label: 'WARNING',
      score,
      badgeClass: 'bg-[#FBEAE0] text-[#9A3F16] border-[#C86428]/45',
      accentHex: '#C86428',
    };
  }
  if (n.severity === 'YELLOW' || score >= 45) {
    return {
      tier: 'P3',
      label: 'CAUTION',
      score,
      badgeClass: 'bg-[#FBF0DD] text-[#9B5A0E] border-[#D5851F]/45',
      accentHex: '#D5851F',
    };
  }
  return {
    tier: 'P4',
    label: 'INFO',
    score,
    badgeClass: 'bg-[#EBF2E4] text-[#465F33] border-[#6B8C52]/40',
    accentHex: '#6B8C52',
  };
}

export function sortAlertsBySmartPriority(list: NotificationRecord[]): NotificationRecord[] {
  return [...list].sort((a, b) => {
    const pa = getAlertPriority(a).score;
    const pb = getAlertPriority(b).score;
    if (pb !== pa) return pb - pa;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

/**
 * Compact 4-aspect walnut-housed railway signal lamp using warm sage/amber/terracotta/crimson lenses.
 */
export function RailwaySignalLamp({
  level,
  orientation = 'horizontal',
  label,
}: {
  level: RiskLevel | 'INFO';
  orientation?: 'horizontal' | 'vertical';
  label?: string;
}) {
  const aspects: Array<RiskLevel> =
    orientation === 'vertical'
      ? ['RED', 'ORANGE', 'YELLOW', 'GREEN']
      : ['GREEN', 'YELLOW', 'ORANGE', 'RED'];

  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={`inline-flex ${
          orientation === 'vertical' ? 'flex-col py-1.5 px-1' : 'flex-row px-1.5 py-1'
        } items-center gap-1 rounded-full bg-[#3B2619] border border-[#5A3E2B]/60 shadow-inner`}
        role="img"
        aria-label={`Railway signal ${level}`}
      >
        {aspects.map((asp) => {
          const active = level === asp || (level === 'INFO' && asp === 'GREEN');
          const color = SIGNAL_COLORS[asp];
          return (
            <span
              key={asp}
              className={`w-2 h-2 rounded-full transition-all ${
                active ? 'animate-signal-beacon' : 'opacity-25'
              }`}
              style={{
                backgroundColor: color,
                boxShadow: active ? `0 0 8px ${color}` : 'none',
              }}
            />
          );
        })}
      </span>
      {label && (
        <span className="text-[10px] font-mono uppercase tracking-wider text-[#5A3E2B] font-semibold">
          {label}
        </span>
      )}
    </span>
  );
}

const VOICE_STORAGE_KEY = 'fogmode_auto_voice_alerts_v2';

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopRailwaySpeech(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export function speakRailwayAnnouncement(text: string): boolean {
  if (!isSpeechSupported()) return false;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.98;
    utterance.pitch = 1;
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function useVoiceAlerts() {
  // Automatic voice alerts enabled by default (browser autoplay rules still require
  // a user click anywhere in the session before Web Speech plays audio).
  const [enabled, setEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(VOICE_STORAGE_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const supported = isSpeechSupported();

  const toggle = useCallback(() => {
    setEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(VOICE_STORAGE_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      if (!next) stopRailwaySpeech();
      return next;
    });
  }, []);

  const announce = useCallback(
    (text: string, force = false) => {
      if (!supported) return false;
      if (!enabled && !force) return false;
      return speakRailwayAnnouncement(text);
    },
    [enabled, supported]
  );

  return { enabled, supported, toggle, announce, stop: stopRailwaySpeech };
}

/**
 * Header toggle for automatic voice alerts.
 */
export function VoiceAlertToggle({
  enabled,
  supported,
  onToggle,
}: {
  enabled: boolean;
  supported: boolean;
  onToggle: () => void;
}) {
  if (!supported) return null;

  return (
    <button
      type="button"
      onClick={onToggle}
      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition inline-flex items-center gap-1.5 ${
        enabled
          ? 'bg-[#EBF2E4] border-[#6B8C52]/45 text-[#465F33] hover:bg-[#E1ECDA]'
          : 'bg-[#FAF7F2] border-[#DDD3C4] text-[#5A3E2B] hover:border-[#CFC3B1]'
      }`}
      title={
        enabled
          ? 'Automatic voice alerts active (click to mute)'
          : 'Voice alerts muted (click to enable automatic spoken alerts)'
      }
      aria-pressed={enabled}
    >
      {enabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
      <span className="hidden sm:inline">{enabled ? 'Auto Voice On' : 'Voice Muted'}</span>
    </button>
  );
}

/**
 * Subtle warm fog ambiance keyed to highest active risk level.
 */
export function FogAmbientLayer({ highestRisk }: { highestRisk: RiskLevel }) {
  const opacity =
    highestRisk === 'RED' ? 0.34 : highestRisk === 'ORANGE' ? 0.28 : highestRisk === 'YELLOW' ? 0.22 : 0.14;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
    >
      <div
        className="absolute -top-28 right-0 w-[560px] h-[380px] rounded-full blur-3xl fog-layer-slow"
        style={{
          background:
            highestRisk === 'RED'
              ? 'radial-gradient(circle, rgba(184,59,59,0.20), rgba(244,240,232,0.5) 55%, transparent 76%)'
              : highestRisk === 'ORANGE'
                ? 'radial-gradient(circle, rgba(200,100,40,0.18), rgba(244,240,232,0.5) 55%, transparent 76%)'
                : highestRisk === 'YELLOW'
                  ? 'radial-gradient(circle, rgba(213,133,31,0.18), rgba(244,240,232,0.5) 55%, transparent 76%)'
                  : 'radial-gradient(circle, rgba(135,169,107,0.22), rgba(244,240,232,0.45) 55%, transparent 76%)',
          opacity,
        }}
      />
    </div>
  );
}

/**
 * Warm frosted holographic notification toasts shown ONLY for genuinely new
 * unread notifications arriving after initial hydration. Automatically announces
 * the highest-priority fresh alert when Auto Voice is enabled.
 */
export function HolographicAlertToasts({
  notifications,
  voiceEnabled,
  onSpeak,
  avoidRightDrawer = false,
}: {
  notifications: NotificationRecord[];
  voiceEnabled: boolean;
  onSpeak: (text: string) => void;
  avoidRightDrawer?: boolean;
}) {
  const seenRef = useRef<Set<string> | null>(null);
  const [toasts, setToasts] = useState<NotificationRecord[]>([]);

  useEffect(() => {
    if (seenRef.current === null) {
      if (notifications.length > 0) {
        seenRef.current = new Set(notifications.map((n) => n.notificationId));
      }
      return;
    }

    const fresh = notifications.filter(
      (n) => !n.read && !seenRef.current!.has(n.notificationId)
    );
    if (fresh.length === 0) return;

    fresh.forEach((n) => seenRef.current!.add(n.notificationId));
    const prioritized = sortAlertsBySmartPriority(fresh);
    setToasts((prev) => [...prioritized.slice(0, 3), ...prev].slice(0, 3));

    if (voiceEnabled && prioritized[0]) {
      const top = prioritized[0];
      const p = getAlertPriority(top);
      onSpeak(`${p.label} alert. ${top.title}. ${top.message}`);
    }
  }, [notifications, voiceEnabled, onSpeak]);

  useEffect(() => {
    if (toasts.length === 0) return;
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.slice(0, -1));
    }, 9500);
    return () => window.clearTimeout(timer);
  }, [toasts]);

  if (toasts.length === 0) return null;

  return (
    <div
      className={`fixed bottom-4 z-50 w-[min(92vw,368px)] space-y-2.5 pointer-events-none transition-all duration-300 ${
        avoidRightDrawer ? 'left-4 sm:left-auto sm:right-[29rem]' : 'right-4'
      }`}
      aria-live="polite"
    >
      {toasts.map((t) => {
        const p = getAlertPriority(t);
        return (
          <div
            key={t.notificationId}
            className="pointer-events-auto glass-panel holo-sheen rounded-2xl p-3.5 border animate-holo-toast-in space-y-1.5"
            style={{
              borderColor: `${p.accentHex}70`,
              background:
                'linear-gradient(135deg, rgba(255,253,249,0.95) 0%, rgba(244,240,232,0.92) 55%, rgba(251,240,221,0.90) 100%)',
              boxShadow: `0 18px 38px -14px rgba(59,38,25,0.28), 0 0 0 1px ${p.accentHex}24 inset`,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <RailwaySignalLamp level={t.severity} />
                <span className={`px-1.5 py-0.5 rounded border text-[9px] font-mono font-bold shrink-0 ${p.badgeClass}`}>
                  {p.tier}
                </span>
                <span className="font-display font-semibold text-xs text-[#3B2619] truncate">
                  {t.title}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setToasts((prev) => prev.filter((item) => item.notificationId !== t.notificationId))
                }
                className="p-1 rounded-lg text-[#765B47] hover:text-[#3B2619] hover:bg-[#EAE2D5]"
                aria-label="Dismiss alert notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-[11px] text-[#5A3E2B] leading-relaxed line-clamp-2">
              {t.message}
            </p>
            <div className="flex items-center justify-between text-[10px] font-mono text-[#765B47] pt-0.5">
              <span className="inline-flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5 text-[#D5851F]" /> {t.category}
              </span>
              {isSpeechSupported() && (
                <button
                  type="button"
                  onClick={() => speakRailwayAnnouncement(`${t.title}. ${t.message}`)}
                  className="inline-flex items-center gap-1 text-[#567540] font-semibold hover:underline"
                >
                  <Volume2 className="w-3 h-3" /> Read Aloud
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
