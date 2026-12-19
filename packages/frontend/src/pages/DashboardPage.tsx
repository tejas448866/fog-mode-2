import React from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Bell,
  Clock,
  GitBranch,
  PauseCircle,
  PlayCircle,
  PlusCircle,
  ShieldCheck,
  Sliders,
  Train,
} from 'lucide-react';
import { api } from '../api/client';
import { IrctcLiveLookup } from '../components/IrctcLiveLookup';
import { JourneyRecoveryTimeline } from '../components/JourneyRecoveryTimeline';
import { RailwaySignalLamp, getAlertPriority, sortAlertsBySmartPriority } from '../components/RailwaySignalAlert';
import { CountUp, SpotlightGlassCard } from '../components/ReactBitsMotion';
import {
  DataSourceBadge,
  RiskBadge,
  formatClock,
  formatRelativeAge,
} from '../components/RiskBadge';
import { TelemetryRadar } from '../components/TelemetryRadar';
import { useFogMode } from '../context/FogModeContext';

export function DashboardPage() {
  const {
    journeys,
    notifications,
    unreadCount,
    selectedJourneyId,
    setSelectedJourneyId,
    selectedSnapshot,
    location,
    setDemoDrawerOpen,
    refreshAll,
    isOffline,
    loadingData,
  } = useFogMode();

  const toggleMonitor = async (id: string, current: boolean) => {
    if (isOffline) return;
    await api.toggleMonitoring(id, !current);
    await refreshAll();
  };

  const atRiskCount = journeys.filter((j) => j.journey.overallRiskLevel !== 'GREEN').length;
  const totalAlternatives = journeys.reduce((sum, j) => sum + j.alternativeRoutes.length, 0);
  const prioritisedRecent = sortAlertsBySmartPriority(notifications).slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#2E1D13]">
            Journey Protection Command Center
          </h1>
          <p className="text-sm text-[#5A3E2B] mt-1">
            Real-time multi-train connection health, delay propagation &amp; recovery readiness.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setDemoDrawerOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-[#FBF0DD] border border-[#D5851F]/45 text-[#9B5A0E] text-xs font-semibold hover:bg-[#F5E3C2] flex items-center gap-2 transition"
          >
            <Sliders className="w-4 h-4" /> Simulate Delay / Outage
          </button>
          <Link
            to="/journeys/new"
            className="px-4 py-2.5 rounded-xl warm-button-primary text-xs font-semibold flex items-center gap-2"
          >
            <PlusCircle className="w-4 h-4" /> Add Protected Journey
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <SpotlightGlassCard className="glass-panel rounded-2xl p-4">
          <div className="text-xs text-[#765B47] flex items-center justify-between font-medium">
            Active Journeys <Train className="w-4 h-4 text-[#6B8C52]" />
          </div>
          <div className="font-display text-3xl font-bold text-[#2E1D13] mt-2">
            <CountUp value={journeys.length} />
          </div>
          <div className="text-[11px] text-[#765B47] mt-1">
            {journeys.filter((j) => j.journey.monitoringEnabled).length} actively monitored
          </div>
        </SpotlightGlassCard>

        <SpotlightGlassCard className="glass-panel rounded-2xl p-4">
          <div className="text-xs text-[#765B47] flex items-center justify-between font-medium">
            Connections At Risk <Activity className="w-4 h-4 text-[#D5851F]" />
          </div>
          <div className="font-display text-3xl font-bold text-[#2E1D13] mt-2">
            <CountUp value={atRiskCount} />
          </div>
          <div className="text-[11px] text-[#765B47] mt-1">
            {atRiskCount === 0 ? 'All buffers nominal' : 'Immediate attention advised'}
          </div>
        </SpotlightGlassCard>

        <SpotlightGlassCard className="glass-panel rounded-2xl p-4">
          <div className="text-xs text-[#765B47] flex items-center justify-between font-medium">
            Recovery Options <GitBranch className="w-4 h-4 text-[#462E1F]" />
          </div>
          <div className="font-display text-3xl font-bold text-[#2E1D13] mt-2">
            <CountUp value={totalAlternatives} />
          </div>
          <div className="text-[11px] text-[#765B47] mt-1">Ready for instant rebooking</div>
        </SpotlightGlassCard>

        <SpotlightGlassCard className="glass-panel rounded-2xl p-4">
          <div className="text-xs text-[#765B47] flex items-center justify-between font-medium">
            Unread Alerts <Bell className="w-4 h-4 text-[#B83B3B]" />
          </div>
          <div className="font-display text-3xl font-bold text-[#2E1D13] mt-2">
            <CountUp value={unreadCount} />
          </div>
          <div className="text-[11px] text-[#765B47] mt-1">Smart P1–P4 prioritised</div>
        </SpotlightGlassCard>
      </div>

      {selectedSnapshot && (
        <JourneyRecoveryTimeline
          snapshot={selectedSnapshot}
          notifications={notifications}
          heading={`AI Journey Recovery Timeline — ${selectedSnapshot.journey.title}`}
        />
      )}

      <IrctcLiveLookup />

      {/* Main Grid */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Active Journeys List */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-lg text-[#2E1D13]">Monitored Journeys</h2>
            {loadingData && <span className="text-xs font-mono text-[#567540]">Refreshing...</span>}
          </div>

          {journeys.length === 0 ? (
            <div className="glass-panel rounded-2xl p-10 text-center space-y-3">
              <ShieldCheck className="w-10 h-10 text-[#6B8C52] mx-auto" />
              <h3 className="font-display text-lg font-semibold text-[#3B2619]">No journeys yet</h3>
              <p className="text-sm text-[#765B47]">
                Create a multi-train journey to activate live connection risk protection.
              </p>
              <Link
                to="/journeys/new"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl warm-button-primary text-sm font-semibold"
              >
                <PlusCircle className="w-4 h-4" /> Build First Journey
              </Link>
            </div>
          ) : (
            journeys.map((snap) => {
              const j = snap.journey;
              const isSelected = j.journeyId === selectedJourneyId;
              const worstRisk = snap.riskAssessments[0];
              return (
                <div
                  key={j.journeyId}
                  onClick={() => setSelectedJourneyId(j.journeyId)}
                  className={`glass-panel rounded-2xl p-5 space-y-4 cursor-pointer transition border ${
                    isSelected
                      ? 'border-[#6B8C52]/65 ring-1 ring-[#6B8C52]/25'
                      : 'border-[#E5DDD0] hover:border-[#CFC3B1]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display font-bold text-base text-[#2E1D13]">{j.title}</h3>
                        <RailwaySignalLamp level={j.overallRiskLevel} />
                        <RiskBadge level={j.overallRiskLevel} size="sm" />
                        {j.status === 'RECOVERED' && (
                          <span className="px-2 py-0.5 rounded-full bg-[#EBF2E4] border border-[#6B8C52]/40 text-[#465F33] text-[10px] font-bold">
                            RECOVERED ROUTE
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#765B47] mt-1 flex items-center gap-3">
                        <span>{j.legs.length} train legs</span>
                        <span>•</span>
                        <span>Updated {formatRelativeAge(snap.syncedAt)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        disabled={isOffline}
                        onClick={() => void toggleMonitor(j.journeyId, j.monitoringEnabled)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-xs text-[#5A3E2B] hover:text-[#3B2619] hover:border-[#CFC3B1] flex items-center gap-1.5 disabled:opacity-40"
                      >
                        {j.monitoringEnabled ? (
                          <>
                            <PauseCircle className="w-3.5 h-3.5 text-[#6B8C52]" /> Monitoring On
                          </>
                        ) : (
                          <>
                            <PlayCircle className="w-3.5 h-3.5 text-[#765B47]" /> Paused
                          </>
                        )}
                      </button>
                      <Link
                        to={`/journeys/${j.journeyId}`}
                        className="px-3 py-1.5 rounded-lg warm-button-primary text-xs font-semibold flex items-center gap-1"
                      >
                        Inspect <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>

                  {/* Mini Leg Timeline */}
                  <div className="grid sm:grid-cols-3 gap-2.5">
                    {j.legs.map((leg) => {
                      const st = snap.trainStatuses[leg.trainNumber];
                      return (
                        <div
                          key={leg.legId}
                          className="rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] p-3 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-xs font-bold text-[#3B2619]">
                              {leg.trainNumber}
                            </span>
                            {st && (
                              <DataSourceBadge
                                source={st.dataSource}
                                offlineOverride={snap.isOfflineSnapshot}
                              />
                            )}
                          </div>
                          <div className="text-xs font-medium text-[#5A3E2B] truncate">
                            {leg.originStationCode} → {leg.destinationStationCode}
                          </div>
                          <div className="flex items-center justify-between text-[11px] font-mono text-[#765B47]">
                            <span>Dep {formatClock(st?.estimatedDeparture ?? leg.scheduledDeparture)}</span>
                            <span
                              className={
                                st && st.delayMinutes > 0
                                  ? 'text-[#B86E14] font-semibold'
                                  : 'text-[#465F33] font-semibold'
                              }
                            >
                              {st?.runningState === 'CANCELLED'
                                ? 'CANCELLED'
                                : st && st.delayMinutes > 0
                                  ? `+${st.delayMinutes}m`
                                  : 'ON TIME'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {worstRisk && (
                    <div className="text-xs text-[#5A3E2B] bg-[#F4F0E8] rounded-xl px-3.5 py-2.5 border border-[#E5DDD0] flex flex-wrap items-center justify-between gap-2">
                      <span>{worstRisk.explanation}</span>
                      <span className="font-mono text-[#9B5A0E] font-bold shrink-0">
                        Miss Risk: {worstRisk.missProbability}%
                      </span>
                    </div>
                  )}

                  {snap.alternativeRoutes.length > 0 && (
                    <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#EBF2E4] border border-[#6B8C52]/35 text-xs">
                      <span className="text-[#465F33] font-medium">
                        {snap.alternativeRoutes.length} alternative recovery route(s) available
                      </span>
                      <Link to="/routes" className="text-[#465F33] font-bold hover:underline">
                        View Options →
                      </Link>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Right Rail: Interactive Corridor Radar, Prioritised Alerts & Upcoming Departures */}
        <div className="lg:col-span-4 space-y-5">
          <TelemetryRadar snapshot={selectedSnapshot} location={location} />

          <div className="glass-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-base text-[#2E1D13] flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#D5851F]" /> Priority Alerts
              </h2>
              <Link to="/notifications" className="text-xs text-[#567540] font-semibold hover:underline">
                View All
              </Link>
            </div>

            {prioritisedRecent.length === 0 ? (
              <p className="text-xs text-[#765B47]">No alerts emitted yet. All journeys nominal.</p>
            ) : (
              <div className="space-y-2.5">
                {prioritisedRecent.map((n) => {
                  const p = getAlertPriority(n);
                  return (
                    <div
                      key={n.notificationId}
                      className={`p-3 rounded-xl border text-xs space-y-1 ${
                        n.read
                          ? 'bg-[#FAF7F2] border-[#E5DDD0] text-[#765B47]'
                          : 'bg-[#FFFDF9] border-[#D5851F]/45 text-[#3B2619] shadow-sm'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 min-w-0">
                          <span className={`px-1.5 py-0.5 rounded border text-[9px] font-mono font-bold shrink-0 ${p.badgeClass}`}>
                            {p.tier}
                          </span>
                          <span className="font-semibold text-[#3B2619] truncate">{n.title}</span>
                        </span>
                        <span className="font-mono text-[10px] text-[#9A8270] shrink-0">
                          {formatRelativeAge(n.createdAt)}
                        </span>
                      </div>
                      <p className="text-[11px] leading-relaxed line-clamp-2">{n.message}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <h2 className="font-display font-semibold text-base text-[#2E1D13] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#6B8C52]" /> Upcoming Departures
            </h2>
            <div className="space-y-2">
              {journeys
                .flatMap((s) =>
                  s.journey.legs.map((l) => ({
                    leg: l,
                    status: s.trainStatuses[l.trainNumber],
                  }))
                )
                .slice(0, 5)
                .map(({ leg, status }) => (
                  <div
                    key={leg.legId}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] text-xs"
                  >
                    <div>
                      <div className="font-mono font-semibold text-[#3B2619]">{leg.trainNumber}</div>
                      <div className="text-[11px] text-[#765B47]">
                        {leg.originStationCode} → {leg.destinationStationCode} (Plat {leg.departurePlatform || 'TBD'})
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <div className="text-[#462E1F] font-semibold">
                        {formatClock(status?.estimatedDeparture ?? leg.scheduledDeparture)}
                      </div>
                      <div className={`text-[10px] ${status?.delayMinutes ? 'text-[#B86E14] font-semibold' : 'text-[#567540]'}`}>
                        {status?.delayMinutes ? `+${status.delayMinutes}m` : 'On time'}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
