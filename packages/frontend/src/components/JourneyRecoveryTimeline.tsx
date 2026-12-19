import React from 'react';
import { MonitoringSnapshot, NotificationRecord, RiskLevel } from '@fogmode/shared';
import {
  Activity,
  Bell,
  CheckCircle2,
  GitBranch,
  Radar,
  ShieldCheck,
} from 'lucide-react';

interface Stage {
  key: string;
  title: string;
  detail: string;
  status: 'done' | 'active' | 'warning' | 'critical' | 'idle';
  icon: React.ReactNode;
}

const STAGE_STYLE: Record<
  Stage['status'],
  { dot: string; border: string; text: string; badge: string }
> = {
  done: {
    dot: 'bg-[#6B8C52] text-[#FAF7F2] shadow-[0_4px_12px_rgba(107,140,82,0.38)]',
    border: 'border-[#6B8C52]/40 bg-[#F4F8F0]',
    text: 'text-[#465F33]',
    badge: 'COMPLETE',
  },
  active: {
    dot: 'bg-[#462E1F] text-[#FAF7F2] shadow-[0_4px_12px_rgba(70,46,31,0.32)]',
    border: 'border-[#765B47]/35 bg-[#FAF7F2]',
    text: 'text-[#462E1F]',
    badge: 'ACTIVE',
  },
  warning: {
    dot: 'bg-[#D5851F] text-[#FFFDF9] shadow-[0_4px_12px_rgba(213,133,31,0.38)]',
    border: 'border-[#D5851F]/45 bg-[#FEF8EC]',
    text: 'text-[#9B5A0E]',
    badge: 'CAUTION',
  },
  critical: {
    dot: 'bg-[#B83B3B] text-[#FFFDF9] shadow-[0_4px_12px_rgba(184,59,59,0.38)]',
    border: 'border-[#B83B3B]/45 bg-[#FBEAEA]',
    text: 'text-[#8E2626]',
    badge: 'ACTION',
  },
  idle: {
    dot: 'bg-[#EAE2D5] text-[#765B47] border border-[#CFC3B1]',
    border: 'border-[#E5DDD0] bg-[#FAF7F2]/70',
    text: 'text-[#765B47]',
    badge: 'STANDBY',
  },
};

function deriveStages(
  snapshot: MonitoringSnapshot | undefined,
  notifications: NotificationRecord[],
  previewRiskLevel?: RiskLevel
): Stage[] {
  if (!snapshot && previewRiskLevel) {
    const atRisk = previewRiskLevel !== 'GREEN';
    const high = previewRiskLevel === 'ORANGE' || previewRiskLevel === 'RED';
    return [
      {
        key: 'detect',
        title: 'Detection',
        detail: 'Ingests live train delay & platform updates',
        status: 'done',
        icon: <Radar className="w-4 h-4" />,
      },
      {
        key: 'risk',
        title: 'Risk Analysis',
        detail: `Evaluates margin & uncertainty (${previewRiskLevel})`,
        status: high ? 'critical' : atRisk ? 'warning' : 'active',
        icon: <Activity className="w-4 h-4" />,
      },
      {
        key: 'alert',
        title: 'Alert Generation',
        detail: atRisk ? 'Priority warning & voice alert armed' : 'Noise suppressed on safe margin',
        status: atRisk ? (high ? 'critical' : 'warning') : 'idle',
        icon: <Bell className="w-4 h-4" />,
      },
      {
        key: 'route',
        title: 'Route Recommendation',
        detail: atRisk ? 'Ranks verified backup connections' : 'Staged if margin deteriorates',
        status: atRisk ? 'active' : 'idle',
        icon: <GitBranch className="w-4 h-4" />,
      },
      {
        key: 'recover',
        title: 'Journey Recovery',
        detail: 'One-click rebooking resumes live watch',
        status: 'idle',
        icon: <ShieldCheck className="w-4 h-4" />,
      },
    ];
  }

  if (!snapshot) return [];

  const journey = snapshot.journey;
  const worstRisk = journey.overallRiskLevel;
  const journeyAlerts = notifications.filter((n) => n.journeyId === journey.journeyId);
  const riskAlerts = journeyAlerts.filter((n) => n.severity !== 'INFO');
  const altCount = snapshot.alternativeRoutes.length;
  const recovered = journey.status === 'RECOVERED';

  return [
    {
      key: 'detect',
      title: 'Detection',
      detail: journey.monitoringEnabled
        ? `${journey.legs.length} train legs actively watched`
        : 'Monitoring paused by passenger',
      status: journey.monitoringEnabled ? 'done' : 'idle',
      icon: <Radar className="w-4 h-4" />,
    },
    {
      key: 'risk',
      title: 'Risk Analysis',
      detail:
        snapshot.riskAssessments.length > 0
          ? `${snapshot.riskAssessments.length} connection(s) • ${worstRisk}`
          : 'Awaiting evaluation',
      status:
        worstRisk === 'RED' || worstRisk === 'ORANGE'
          ? 'critical'
          : worstRisk === 'YELLOW'
            ? 'warning'
            : snapshot.riskAssessments.length > 0
              ? 'done'
              : 'idle',
      icon: <Activity className="w-4 h-4" />,
    },
    {
      key: 'alert',
      title: 'Alert Generation',
      detail:
        riskAlerts.length > 0
          ? `${riskAlerts.length} risk advisory alert(s) logged`
          : 'No risk alerts emitted',
      status:
        riskAlerts.length > 0
          ? worstRisk === 'RED' || worstRisk === 'ORANGE'
            ? 'critical'
            : 'warning'
          : 'idle',
      icon: <Bell className="w-4 h-4" />,
    },
    {
      key: 'route',
      title: 'Route Recommendation',
      detail:
        altCount > 0
          ? `${altCount} alternative route(s) ranked`
          : recovered
            ? 'Revised itinerary applied'
            : 'On standby while safe',
      status: altCount > 0 ? 'active' : recovered ? 'done' : 'idle',
      icon: <GitBranch className="w-4 h-4" />,
    },
    {
      key: 'recover',
      title: 'Journey Recovery',
      detail: recovered
        ? 'Recovered route active & monitored'
        : worstRisk === 'GREEN'
          ? 'Nominal — recovery not required'
          : 'Ready for passenger confirmation',
      status: recovered ? 'done' : worstRisk === 'GREEN' ? 'idle' : 'active',
      icon: recovered ? <CheckCircle2 className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />,
    },
  ];
}

export function JourneyRecoveryTimeline({
  snapshot,
  notifications = [],
  previewRiskLevel,
  heading = 'AI Journey Recovery Pipeline',
}: {
  snapshot?: MonitoringSnapshot;
  notifications?: NotificationRecord[];
  previewRiskLevel?: RiskLevel;
  heading?: string;
}) {
  const stages = deriveStages(snapshot, notifications, previewRiskLevel);
  if (stages.length === 0) return null;

  return (
    <div className="glass-panel rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#6B8C52]" />
          <h3 className="font-display font-semibold text-sm text-[#3B2619]">{heading}</h3>
        </div>
        <span className="text-[10px] font-mono uppercase tracking-wider text-[#765B47]">
          {previewRiskLevel ? 'DEMO FLOW PREVIEW' : snapshot?.journey.overallRiskLevel}
        </span>
      </div>

      <div className="relative">
        <div
          aria-hidden="true"
          className="hidden lg:block absolute left-8 right-8 top-5 h-0.5 rounded-full timeline-connector-flow opacity-80"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 relative">
          {stages.map((stage, idx) => {
            const s = STAGE_STYLE[stage.status];
            return (
              <div
                key={stage.key}
                className={`rounded-xl border p-3.5 transition-all hover:-translate-y-0.5 ${s.border}`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${s.dot}`}
                  >
                    {stage.icon}
                  </span>
                  <span className={`text-[9px] font-mono font-bold ${s.text}`}>
                    0{idx + 1} • {s.badge}
                  </span>
                </div>
                <div className="font-display font-semibold text-xs text-[#3B2619]">
                  {stage.title}
                </div>
                <p className="text-[11px] text-[#5A3E2B] leading-snug mt-0.5">
                  {stage.detail}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
