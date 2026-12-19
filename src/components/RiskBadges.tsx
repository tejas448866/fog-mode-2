import React from 'react';
import { Activity, AlertTriangle, CheckCircle2, ShieldAlert, XOctagon } from 'lucide-react';
import type { ConfidenceLevel, DataSource, RiskLevel } from '../types/fogMode';

export function RiskBadge({ level, size = 'md' }: { level: RiskLevel; size?: 'sm' | 'md' | 'lg' }) {
  const styles: Record<RiskLevel, { cls: string; label: string; icon: React.ReactNode }> = {
    GREEN: {
      cls: 'bg-[#0D9488]/20 text-[#115E59] border-[#0D9488]/55',
      label: 'GREEN • SAFE',
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-[#5D7C42]" />
    },
    YELLOW: {
      cls: 'bg-[#D97706]/18 text-[#92400E] border-[#D97706]/45',
      label: 'YELLOW • AT RISK',
      icon: <AlertTriangle className="w-3.5 h-3.5 text-[#D97706]" />
    },
    ORANGE: {
      cls: 'bg-[#D97706]/18 text-[#7B3B10] border-[#D97706]/45',
      label: 'ORANGE • HIGH RISK',
      icon: <ShieldAlert className="w-3.5 h-3.5 text-[#D97706]" />
    },
    RED: {
      cls: 'bg-rose-100 text-rose-900 border-rose-300',
      label: 'RED • LIKELY MISSED',
      icon: <XOctagon className="w-3.5 h-3.5 text-rose-700" />
    }
  };

  const s = styles[level];
  const sz =
    size === 'sm'
      ? 'px-2.5 py-0.5 text-[11px]'
      : size === 'lg'
      ? 'px-3.5 py-1.5 text-sm'
      : 'px-3 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-bold tracking-wide ${s.cls} ${sz}`}
    >
      {s.icon}
      {s.label}
    </span>
  );
}

export function DataSourceBadge({
  source,
  offlineOverride
}: {
  source: DataSource;
  offlineOverride?: boolean;
}) {
  const effective: DataSource = offlineOverride ? 'CACHED' : source;
  const styles: Record<DataSource, string> = {
    LIVE: 'bg-[#0D9488]/20 text-[#115E59] border-[#0D9488]/50',
    DELAYED: 'bg-[#D97706]/18 text-[#92400E] border-[#D97706]/45',
    ESTIMATED: 'bg-[#1B3A5C]/10 text-[#1B3A5C] border-[#1B3A5C]/25',
    CACHED: 'bg-[#1B3A5C]/12 text-[#1B3A5C] border-[#1B3A5C]/25',
    SIMULATED: 'bg-[#D97706]/22 text-[#92400E] border-[#D97706]/50',
    UNAVAILABLE: 'bg-rose-100 text-rose-900 border-rose-300'
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-mono font-semibold uppercase tracking-wider ${styles[effective]}`}
    >
      <Activity className="w-2.5 h-2.5" />
      {offlineOverride ? 'OFFLINE CACHED' : effective}
    </span>
  );
}

export function ConfidenceBadge({ level }: { level: ConfidenceLevel }) {
  const map: Record<ConfidenceLevel, string> = {
    HIGH: 'text-[#115E59] bg-[#0D9488]/20 border-[#0D9488]/50',
    MEDIUM: 'text-[#1B3A5C] bg-[#EEF2F7] border-[#1B3A5C]/20',
    LOW: 'text-[#92400E] bg-[#D97706]/18 border-[#D97706]/45',
    UNCERTAIN: 'text-rose-900 bg-rose-100 border-rose-300'
  };

  return (
    <span className={`px-2 py-0.5 rounded border text-[11px] font-mono font-semibold ${map[level]}`}>
      Confidence: {level}
    </span>
  );
}

export function formatTimeShort(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatRelativeAge(iso?: string): string {
  if (!iso) return 'unknown';
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (mins === 0) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  return `${Math.round(mins / 60)}h ago`;
}
