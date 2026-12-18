import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck, MailCheck } from 'lucide-react';
import { api } from '../api/client';
import { formatClock, formatRelativeAge } from '../components/RiskBadge';
import { useFogMode } from '../context/FogModeContext';

export function NotificationsPage() {
  const { notifications, refreshAll, isOffline } = useFogMode();
  const [filter, setFilter] = useState<'ALL' | 'UNREAD' | 'RISK' | 'RECOVERY'>('ALL');
  const [receipts, setReceipts] = useState<Array<Record<string, unknown>>>([]);

  useEffect(() => {
    if (isOffline) return;
    api
      .getNotificationReceipts()
      .then((res) => setReceipts(res.receipts))
      .catch(() => {});
  }, [notifications.length, isOffline]);

  const filtered = notifications.filter((n) => {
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
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Notification &amp; Alert Centre
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Deduplicated, hysteresis-protected multi-channel alerts across In-App, Email, SMS, and Push.
          </p>
        </div>

        <button
          disabled={isOffline}
          onClick={() => void handleReadAll()}
          className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-200 hover:border-cyan-400/40 flex items-center gap-1.5 disabled:opacity-40"
        >
          <CheckCheck className="w-4 h-4 text-cyan-400" /> Mark All Read
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {(['ALL', 'UNREAD', 'RISK', 'RECOVERY'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border ${
              filter === tab
                ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                : 'bg-navy-900/70 border-slate-800 text-slate-400'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-3">
          {filtered.length === 0 ? (
            <div className="glass-panel rounded-2xl p-10 text-center text-slate-400 text-sm">
              No notifications match this filter.
            </div>
          ) : (
            filtered.map((n) => (
              <div
                key={n.notificationId}
                className={`glass-panel rounded-2xl p-4 space-y-2 border ${
                  n.read ? 'border-slate-800/80 opacity-80' : 'border-cyan-500/40'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-cyan-400" />
                    <span className="font-display font-semibold text-sm text-white">{n.title}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-300">
                      {n.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] font-mono text-slate-400">
                      {formatClock(n.createdAt)} ({formatRelativeAge(n.createdAt)})
                    </span>
                    <button
                      disabled={isOffline}
                      onClick={() => void handleToggleRead(n.notificationId, n.read)}
                      className="text-xs text-cyan-400 hover:underline disabled:opacity-40"
                    >
                      {n.read ? 'Mark Unread' : 'Mark Read'}
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{n.message}</p>
                <div className="text-[11px] font-mono text-slate-500">
                  Channels: {n.channelsDelivered.join(', ')} • DedupeKey: {n.dedupeKey}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Channel Delivery Receipts */}
        <div className="lg:col-span-4 glass-panel rounded-2xl p-5 space-y-3 h-fit">
          <div className="flex items-center gap-2 text-sm font-display font-semibold text-white">
            <MailCheck className="w-4 h-4 text-emerald-400" /> Multi-Channel Dispatch Log
          </div>
          {receipts.length === 0 ? (
            <p className="text-xs text-slate-400">
              Channel delivery receipts (SNS / Simulated SMS / Email / Push) appear here when alerts trigger.
            </p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {receipts.slice(0, 15).map((r, i) => (
                <div key={i} className="p-2.5 rounded-xl bg-navy-950/80 border border-slate-800 text-[11px]">
                  <div className="flex justify-between font-mono text-cyan-300">
                    <span>{String(r.channel)}</span>
                    <span>{String(r.status)}</span>
                  </div>
                  <div className="text-slate-400 mt-0.5">{String(r.detail ?? r.provider)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
