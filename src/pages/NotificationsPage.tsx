import React, { useState } from 'react';
import { Bell, CheckCheck, Send } from 'lucide-react';
import { useFogMode } from '../context/FogModeContext';
import { formatRelativeAge, formatTimeShort } from '../components/RiskBadges';
import AnimatedList from '../components/react-bits/AnimatedList';

export function NotificationsPage() {
  const {
    notifications,
    receipts,
    markNotificationRead,
    markAllNotificationsRead,
    isOffline
  } = useFogMode();

  const [filter, setFilter] = useState<'ALL' | 'UNREAD' | 'RISK' | 'RECOVERY'>('ALL');

  const filtered = notifications.filter((n) => {
    if (filter === 'UNREAD') return !n.read;
    if (filter === 'RISK') {
      return (
        n.category === 'CONNECTION_RISK_DETECTED' ||
        n.category === 'HIGH_RISK_WARNING' ||
        n.category === 'CONNECTION_LIKELY_MISSED' ||
        n.category === 'TRAIN_DELAY_DETECTED'
      );
    }
    if (filter === 'RECOVERY') {
      return n.category === 'ALTERNATIVE_ROUTE_AVAILABLE' || n.category === 'JOURNEY_RECOVERED';
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0E2238]">
            Notification & Alert Centre
          </h1>
          <p className="text-sm text-[#0E2238]/65 mt-1">
            Deduplicated, hysteresis-protected multi-channel alerts across In-App, Email, SMS, and
            Push.
          </p>
        </div>

        <button
          disabled={isOffline}
          onClick={markAllNotificationsRead}
          className="px-4 py-2 rounded-xl bg-white border border-[#0E2238]/15 text-xs font-bold text-[#0E2238] hover:bg-[#F8FAFC] flex items-center gap-1.5 disabled:opacity-40"
        >
          <CheckCheck className="w-4 h-4 text-[#0F766E]" /> Mark All Read
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['ALL', 'UNREAD', 'RISK', 'RECOVERY'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${
              filter === tab
                ? 'bg-[#0D9488] text-[#F8FAFC] border-[#0D9488]/50 text-[#0E2238]'
                : 'bg-white border-[#0E2238]/12 text-[#0E2238]/65'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          {filtered.length === 0 ? (
            <div className="glass-panel rounded-2xl p-10 text-center text-[#0E2238]/60 text-sm">
              No notifications match this filter.
            </div>
          ) : (
            <AnimatedList
              items={filtered.map((n) => ({
                id: n.notificationId,
                title: n.title,
                description: n.message,
                meta: formatRelativeAge(n.createdAt)
              }))}
              frame={false}
              theme="light"
              accentColor="#0D9488"
              maxHeight={520}
              renderItem={(_item, idx) => {
                const n = filtered[idx];
                if (!n) return null;
                return (
                  <div
                    className={`glass-panel rounded-2xl p-4 space-y-2 border ${
                      n.read ? 'border-[#0E2238]/10 opacity-75' : 'border-[#0D9488]/50'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Bell className="w-4 h-4 text-[#0F766E]" />
                        <span className="font-display font-bold text-sm text-[#0E2238]">
                          {n.title}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#EEF2F7] text-[10px] font-mono text-[#0E2238]">
                          {n.category}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[11px] font-mono text-[#0E2238]/55">
                          {formatTimeShort(n.createdAt)} ({formatRelativeAge(n.createdAt)})
                        </span>
                        <button
                          disabled={isOffline}
                          onClick={() => markNotificationRead(n.notificationId, !n.read)}
                          className="text-xs font-bold text-[#0E2238] hover:underline disabled:opacity-40"
                        >
                          {n.read ? 'Mark Unread' : 'Mark Read'}
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-[#0E2238]/80 leading-relaxed">{n.message}</p>
                    <div className="text-[11px] font-mono text-[#0E2238]/55">
                      Channels: {n.channelsDelivered.join(', ')} • DedupeKey: {n.dedupeKey}
                    </div>
                  </div>
                );
              }}
            />
          )}
        </div>

        <div className="lg:col-span-4 glass-panel rounded-2xl p-5 space-y-3 h-fit">
          <div className="flex items-center gap-2 text-sm font-display font-bold text-[#0E2238]">
            <Send className="w-4 h-4 text-[#0F766E]" /> Multi-Channel Dispatch Log
          </div>
          {receipts.length === 0 ? (
            <p className="text-xs text-[#0E2238]/60">
              Channel delivery receipts (SNS / Simulated SMS / Email / Push) appear here when alerts
              trigger.
            </p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {receipts.slice(0, 15).map((r, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#0E2238]/10 text-[11px]"
                >
                  <div className="flex justify-between font-mono font-bold text-[#0E2238]">
                    <span>{r.channel}</span>
                    <span className="text-[#0F766E]">{r.status}</span>
                  </div>
                  <div className="text-[#0E2238]/70 mt-0.5">{r.detail}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
