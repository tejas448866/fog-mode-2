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
      bg: 'bg-[#EBF2E4] text-[#465F33] border-[#6B8C52]/40',
      label: 'GREEN • SAFE',
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
    },
    YELLOW: {
      bg: 'bg-[#FBF0DD] text-[#9B5A0E] border-[#D5851F]/45',
      label: 'YELLOW • AT RISK',
      icon: <AlertTriangle className="w-3.5 h-3.5" />,
    },
    ORANGE: {
      bg: 'bg-[#FBEAE0] text-[#9A3F16] border-[#C86428]/45',
      label: 'ORANGE • HIGH RISK',
      icon: <ShieldAlert className="w-3.5 h-3.5" />,
    },
    RED: {
      bg: 'bg-[#FBEAEA] text-[#8E2626] border-[#B83B3B]/45',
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
    LIVE: 'bg-[#EBF2E4] text-[#465F33] border-[#6B8C52]/40',
    DELAYED: 'bg-[#FBF0DD] text-[#9B5A0E] border-[#D5851F]/40',
    ESTIMATED: 'bg-[#F4F0E8] text-[#5A3E2B] border-[#CFC3B1]',
    CACHED: 'bg-[#EAE2D5] text-[#5A3E2B] border-[#CFC3B1]',
    SIMULATED: 'bg-[#F2ECE1] text-[#6B4E35] border-[#BFA992]',
    UNAVAILABLE: 'bg-[#FBEAEA] text-[#8E2626] border-[#B83B3B]/40',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-mono uppercase tracking-wider font-semibold ${styles[effective]}`}
    >
      <Radio className="w-2.5 h-2.5" />
      {offlineOverride ? 'OFFLINE CACHED' : effective}
    </span>
  );
}

export function ConfidenceBadge({ level }: { level: ConfidenceLevel }) {
  const styles: Record<ConfidenceLevel, string> = {
    HIGH: 'text-[#465F33] bg-[#EBF2E4] border-[#6B8C52]/35',
    MEDIUM: 'text-[#5A3E2B] bg-[#F4F0E8] border-[#CFC3B1]',
    LOW: 'text-[#9B5A0E] bg-[#FBF0DD] border-[#D5851F]/40',
    UNCERTAIN: 'text-[#8E2626] bg-[#FBEAEA] border-[#B83B3B]/40',
  };

  return (
    <span className={`px-2 py-0.5 rounded border text-[11px] font-mono font-semibold ${styles[level]}`}>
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
