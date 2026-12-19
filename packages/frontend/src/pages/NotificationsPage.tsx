import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck, MailCheck, Sparkles, Volume2 } from 'lucide-react';
import { api } from '../api/client';
import {
  RailwaySignalLamp,
  getAlertPriority,
  isSpeechSupported,
  sortAlertsBySmartPriority,
  speakRailwayAnnouncement,
} from '../components/RailwaySignalAlert';
import { formatClock, formatRelativeAge } from '../components/RiskBadge';
import { useFogMode } from '../context/FogModeContext';

export function NotificationsPage() {
  const { notifications, refreshAll, isOffline } = useFogMode();
  const [filter, setFilter] = useState<'ALL' | 'UNREAD' | 'RISK' | 'RECOVERY'>('ALL');
  const [sortMode, setSortMode] = useState<'PRIORITY' | 'NEWEST'>('PRIORITY');
  const [receipts, setReceipts] = useState<Array<Record<string, unknown>>>([]);

  useEffect(() => {
    if (isOffline) return;
    api
      .getNotificationReceipts()
      .then((res) => setReceipts(res.receipts))
      .catch(() => {});
  }, [notifications.length, isOffline]);

  const filteredRaw = notifications.filter((n) => {
    if (filter === 'UNREAD') return !n.read;
    if (filter === 'RISK')
      return (
        n.category === 'CONNECTION_RISK_DETECTED' ||
        n.category === 'HIGH_RISK_WARNING' ||
        n.category === 'CONNECTION_LIKELY_MISSED' ||
        n.category === 'TRAIN_DELAY_DETECTED'
      );
    if (filter === 'RECOVERY')
      return (
        n.category === 'ALTERNATIVE_ROUTE_AVAILABLE' || n.category === 'JOURNEY_RECOVERED'
      );
    return true;
  });

  const filtered =
    sortMode === 'PRIORITY'
      ? sortAlertsBySmartPriority(filteredRaw)
      : [...filteredRaw].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );

  const topPriorityAlert = sortAlertsBySmartPriority(notifications)[0];

  const handleToggleRead = async (id: string, currentRead: boolean) => {
    if (isOffline) return;
    await api.markNotificationRead(id, !currentRead);
    await refreshAll();
  };

  const handleReadAll = async () => {
    if (isOffline) return;
    await api.markAllNotificationsRead();
    await refreshAll();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#2E1D13]">
            Notification &amp; Alert Centre
          </h1>
          <p className="text-sm text-[#5A3E2B] mt-1">
            Smart P1–P4 alert prioritisation, deduplication, and multi-channel dispatch receipts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isSpeechSupported() && topPriorityAlert && (
            <button
              type="button"
              onClick={() => {
                const p = getAlertPriority(topPriorityAlert);
                speakRailwayAnnouncement(
                  `Top priority ${p.label} alert. ${topPriorityAlert.title}. ${topPriorityAlert.message}`
                );
              }}
              className="px-4 py-2 rounded-xl bg-[#FBF0DD] border border-[#D5851F]/45 text-xs font-semibold text-[#9B5A0E] hover:bg-[#F5E3C2] flex items-center gap-1.5"
            >
              <Volume2 className="w-4 h-4" /> Read Priority Alert
            </button>
          )}
          <button
            disabled={isOffline}
            onClick={() => void handleReadAll()}
            className="px-4 py-2 rounded-xl bg-[#FFFDF9] border border-[#CFC3B1] text-xs font-semibold text-[#3B2619] hover:border-[#6B8C52]/50 flex items-center gap-1.5 disabled:opacity-40"
          >
            <CheckCheck className="w-4 h-4 text-[#6B8C52]" /> Mark All Read
          </button>
        </div>
      </div>

      {/* Priority Summary Strip (computed directly from real notifications) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          {
            label: 'P1 • Critical',
            level: 'RED' as const,
            count: notifications.filter((n) => getAlertPriority(n).tier === 'P1').length,
            tone: 'border-[#B83B3B]/40 text-[#8E2626]',
          },
          {
            label: 'P2 • Warning',
            level: 'ORANGE' as const,
            count: notifications.filter((n) => getAlertPriority(n).tier === 'P2').length,
            tone: 'border-[#C86428]/40 text-[#9A3F16]',
          },
          {
            label: 'P3 • Caution',
            level: 'YELLOW' as const,
            count: notifications.filter((n) => getAlertPriority(n).tier === 'P3').length,
            tone: 'border-[#D5851F]/45 text-[#9B5A0E]',
          },
          {
            label: 'P4 • Information',
            level: 'INFO' as const,
            count: notifications.filter((n) => getAlertPriority(n).tier === 'P4').length,
            tone: 'border-[#6B8C52]/40 text-[#465F33]',
          },
        ].map((bucket) => (
          <div
            key={bucket.label}
            className={`glass-panel rounded-2xl p-3.5 border flex items-center justify-between gap-2 ${bucket.tone}`}
          >
            <div className="space-y-1">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#765B47]">
                {bucket.label}
              </div>
              <div className="font-display text-2xl font-bold text-[#3B2619]">{bucket.count}</div>
            </div>
            <RailwaySignalLamp level={bucket.level} orientation="vertical" />
          </div>
        ))}
      </div>

      {/* Filters & Smart Priority Sort */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(['ALL', 'UNREAD', 'RISK', 'RECOVERY'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                filter === tab
                  ? 'bg-[#462E1F] border-[#462E1F] text-[#FAF7F2]'
                  : 'bg-[#FFFDF9] border-[#DDD3C4] text-[#5A3E2B] hover:border-[#CFC3B1]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EAE2D5] border border-[#DDD3C4]">
          <button
            type="button"
            onClick={() => setSortMode('PRIORITY')}
            className={`px-3 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition ${
              sortMode === 'PRIORITY'
                ? 'bg-[#FFFDF9] text-[#3B2619] shadow-sm'
                : 'text-[#765B47] hover:text-[#3B2619]'
            }`}
          >
            <Sparkles className="w-3 h-3 text-[#D5851F]" /> Smart Priority
          </button>
          <button
            type="button"
            onClick={() => setSortMode('NEWEST')}
            className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition ${
              sortMode === 'NEWEST'
                ? 'bg-[#FFFDF9] text-[#3B2619] shadow-sm'
                : 'text-[#765B47] hover:text-[#3B2619]'
            }`}
          >
            Newest First
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-3">
          {filtered.length === 0 ? (
            <div className="glass-panel rounded-2xl p-10 text-center text-[#765B47] text-sm">
              No notifications match this filter.
            </div>
          ) : (
            filtered.map((n) => {
              const p = getAlertPriority(n);
              return (
                <div
                  key={n.notificationId}
                  className={`glass-panel holo-sheen rounded-2xl p-4 space-y-2 border ${
                    n.read ? 'border-[#E5DDD0] opacity-80' : 'border-[#D5851F]/50'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <RailwaySignalLamp level={n.severity} />
                      <span className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold ${p.badgeClass}`}>
                        {p.tier} • {p.label}
                      </span>
                      <Bell className="w-3.5 h-3.5 text-[#D5851F]" />
                      <span className="font-display font-semibold text-sm text-[#3B2619]">{n.title}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      {isSpeechSupported() && (
                        <button
                          type="button"
                          onClick={() => speakRailwayAnnouncement(`${n.title}. ${n.message}`)}
                          className="text-xs text-[#567540] font-semibold hover:underline inline-flex items-center gap-1"
                          title="Read alert aloud using browser speech"
                        >
                          <Volume2 className="w-3.5 h-3.5" /> Speak
                        </button>
                      )}
                      <span className="text-[11px] font-mono text-[#765B47]">
                        {formatClock(n.createdAt)} ({formatRelativeAge(n.createdAt)})
                      </span>
                      <button
                        disabled={isOffline}
                        onClick={() => void handleToggleRead(n.notificationId, n.read)}
                        className="text-xs text-[#B86E14] font-semibold hover:underline disabled:opacity-40"
                      >
                        {n.read ? 'Mark Unread' : 'Mark Read'}
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-[#5A3E2B] leading-relaxed">{n.message}</p>
                  <div className="text-[11px] font-mono text-[#765B47] flex flex-wrap gap-x-3 gap-y-1">
                    <span>Category: {n.category}</span>
                    <span>•</span>
                    <span>Score: {p.score}</span>
                    <span>•</span>
                    <span>Channels: {n.channelsDelivered.join(', ')}</span>
                    <span>•</span>
                    <span>DedupeKey: {n.dedupeKey}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Channel Delivery Receipts */}
        <div className="lg:col-span-4 glass-panel rounded-2xl p-5 space-y-3 h-fit">
          <div className="flex items-center gap-2 text-sm font-display font-semibold text-[#3B2619]">
            <MailCheck className="w-4 h-4 text-[#6B8C52]" /> Multi-Channel Dispatch Log
          </div>
          {receipts.length === 0 ? (
            <p className="text-xs text-[#765B47]">
              Channel delivery receipts (SNS / Simulated SMS / Email / Push) appear here when alerts trigger.
            </p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {receipts.slice(0, 15).map((r, i) => (
                <div key={i} className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] text-[11px]">
                  <div className="flex justify-between font-mono text-[#567540] font-semibold">
                    <span>{String(r.channel)}</span>
                    <span>{String(r.status)}</span>
                  </div>
                  <div className="text-[#5A3E2B] mt-0.5">{String(r.detail ?? r.provider)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
