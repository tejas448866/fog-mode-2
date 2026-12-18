import React from 'react';
import { ConfidenceLevel, DataSourceType, RiskLevel } from '@fogmode/shared';
import { AlertTriangle, CheckCircle2, Radio, ShieldAlert, XOctagon } from 'lucide-react';

export function RiskBadge({
  level,
  size = 'md',
}: {
  level: RiskLevel;
  size?: 'sm' | 'md' | 'lg';
}) {
  const styles: Record<RiskLevel, { bg: string; label: string; icon: React.ReactNode }> = {
    GREEN: {
      bg: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
      label: 'GREEN • SAFE',
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
    },
    YELLOW: {
      bg: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
      label: 'YELLOW • AT RISK',
      icon: <AlertTriangle className="w-3.5 h-3.5" />,
    },
    ORANGE: {
      bg: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
      label: 'ORANGE • HIGH RISK',
      icon: <ShieldAlert className="w-3.5 h-3.5" />,
    },
    RED: {
      bg: 'bg-rose-500/15 text-rose-300 border-rose-500/45',
      label: 'RED • LIKELY MISSED',
      icon: <XOctagon className="w-3.5 h-3.5" />,
    },
  };

  const s = styles[level];
  const sizeClass =
    size === 'sm'
      ? 'px-2 py-0.5 text-[11px]'
      : size === 'lg'
        ? 'px-3.5 py-1.5 text-sm'
        : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold tracking-wide ${s.bg} ${sizeClass}`}
    >
      {s.icon}
      {s.label}
    </span>
  );
}

export function DataSourceBadge({
  source,
  offlineOverride,
}: {
  source: DataSourceType;
  offlineOverride?: boolean;
}) {
  const effective: DataSourceType = offlineOverride ? 'CACHED' : source;
  const styles: Record<DataSourceType, string> = {
    LIVE: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
    DELAYED: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    ESTIMATED: 'bg-blue-500/15 text-blue-300 border-blue-500/35',
    CACHED: 'bg-slate-600/25 text-slate-300 border-slate-500/40',
    SIMULATED: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/35',
    UNAVAILABLE: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-mono uppercase tracking-wider ${styles[effective]}`}
    >
      <Radio className="w-2.5 h-2.5" />
      {offlineOverride ? 'OFFLINE CACHED' : effective}
    </span>
  );
}

export function ConfidenceBadge({ level }: { level: ConfidenceLevel }) {
  const styles: Record<ConfidenceLevel, string> = {
    HIGH: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30',
    MEDIUM: 'text-cyan-300 bg-cyan-500/10 border-cyan-500/30',
    LOW: 'text-amber-300 bg-amber-500/10 border-amber-500/30',
    UNCERTAIN: 'text-rose-300 bg-rose-500/10 border-rose-500/30',
  };

  return (
    <span className={`px-2 py-0.5 rounded border text-[11px] font-mono ${styles[level]}`}>
      Confidence: {level}
    </span>
  );
}

export function formatClock(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatRelativeAge(iso?: string): string {
  if (!iso) return 'unknown';
  const diffMin = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMin === 0) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  return `${Math.round(diffMin / 60)}h ago`;
}
