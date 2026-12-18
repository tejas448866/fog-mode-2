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
import {
  DataSourceBadge,
  RiskBadge,
  formatClock,
  formatRelativeAge,
} from '../components/RiskBadge';
import { useFogMode } from '../context/FogModeContext';

export function DashboardPage() {
  const {
    journeys,
    notifications,
    unreadCount,
    selectedJourneyId,
    setSelectedJourneyId,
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

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Journey Protection Command Center
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Real-time multi-train connection health, delay propagation &amp; recovery readiness.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setDemoDrawerOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-indigo-500/15 border border-indigo-400/35 text-indigo-200 text-xs font-semibold hover:bg-indigo-500/25 flex items-center gap-2"
          >
            <Sliders className="w-4 h-4" /> Simulate Delay / Outage
          </button>
          <Link
            to="/journeys/new"
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white text-xs font-semibold shadow-lg shadow-blue-500/20 flex items-center gap-2"
          >
            <PlusCircle className="w-4 h-4" /> Add Protected Journey
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel rounded-2xl p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            Active Journeys <Train className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="font-display text-2xl font-bold text-white mt-2">{journeys.length}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            {journeys.filter((j) => j.journey.monitoringEnabled).length} actively monitored
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            Connections At Risk <Activity className="w-4 h-4 text-amber-400" />
          </div>
          <div className="font-display text-2xl font-bold text-white mt-2">{atRiskCount}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            {atRiskCount === 0 ? 'All buffers nominal' : 'Immediate attention advised'}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            Recovery Options <GitBranch className="w-4 h-4 text-blue-400" />
          </div>
          <div className="font-display text-2xl font-bold text-white mt-2">{totalAlternatives}</div>
          <div className="text-[11px] text-slate-400 mt-1">Ready for instant rebooking</div>
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            Unread Alerts <Bell className="w-4 h-4 text-rose-400" />
          </div>
          <div className="font-display text-2xl font-bold text-white mt-2">{unreadCount}</div>
          <div className="text-[11px] text-slate-400 mt-1">Hysteresis-filtered</div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Active Journeys List */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-lg text-white">Monitored Journeys</h2>
            {loadingData && <span className="text-xs font-mono text-cyan-300">Refreshing...</span>}
          </div>

          {journeys.length === 0 ? (
            <div className="glass-panel rounded-2xl p-10 text-center space-y-3">
              <ShieldCheck className="w-10 h-10 text-cyan-400 mx-auto" />
              <h3 className="font-display text-lg font-semibold text-white">No journeys yet</h3>
              <p className="text-sm text-slate-400">
                Create a multi-train journey to activate live connection risk protection.
              </p>
              <Link
                to="/journeys/new"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-electric-600 text-white text-sm font-semibold"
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
                    isSelected ? 'border-cyan-400/50 ring-1 ring-cyan-400/20' : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display font-bold text-base text-white">{j.title}</h3>
                        <RiskBadge level={j.overallRiskLevel} size="sm" />
                        {j.status === 'RECOVERED' && (
                          <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 text-[10px] font-bold">
                            RECOVERED ROUTE
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 mt-1 flex items-center gap-3">
                        <span>{j.legs.length} train legs</span>
                        <span>•</span>
                        <span>Updated {formatRelativeAge(snap.syncedAt)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        disabled={isOffline}
                        onClick={() => void toggleMonitor(j.journeyId, j.monitoringEnabled)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-300 hover:text-white flex items-center gap-1.5 disabled:opacity-40"
                      >
                        {j.monitoringEnabled ? (
                          <>
                            <PauseCircle className="w-3.5 h-3.5 text-emerald-400" /> Monitoring On
                          </>
                        ) : (
                          <>
                            <PlayCircle className="w-3.5 h-3.5 text-slate-400" /> Paused
                          </>
                        )}
                      </button>
                      <Link
                        to={`/journeys/${j.journeyId}`}
                        className="px-3 py-1.5 rounded-lg bg-electric-600/80 hover:bg-electric-500 text-white text-xs font-semibold flex items-center gap-1"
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
                          className="rounded-xl bg-navy-950/75 border border-slate-800/90 p-3 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-xs font-bold text-cyan-300">
                              {leg.trainNumber}
                            </span>
                            {st && (
                              <DataSourceBadge
                                source={st.dataSource}
                                offlineOverride={snap.isOfflineSnapshot}
                              />
                            )}
                          </div>
                          <div className="text-xs font-medium text-slate-200 truncate">
                            {leg.originStationCode} → {leg.destinationStationCode}
                          </div>
                          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                            <span>Dep {formatClock(st?.estimatedDeparture ?? leg.scheduledDeparture)}</span>
                            <span
                              className={
                                st && st.delayMinutes > 0 ? 'text-amber-300 font-semibold' : 'text-emerald-400'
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
                    <div className="text-xs text-slate-300 bg-slate-900/70 rounded-xl px-3.5 py-2.5 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      <span>{worstRisk.explanation}</span>
                      <span className="font-mono text-cyan-300 shrink-0">
                        Miss Risk: {worstRisk.missProbability}%
                      </span>
                    </div>
                  )}

                  {snap.alternativeRoutes.length > 0 && (
                    <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-xs">
                      <span className="text-cyan-200 font-medium">
                        {snap.alternativeRoutes.length} alternative recovery route(s) available
                      </span>
                      <Link to="/routes" className="text-cyan-300 font-semibold hover:underline">
                        View Options →
                      </Link>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Right Rail: Recent Alerts & Upcoming Departures */}
        <div className="lg:col-span-4 space-y-5">
          <div className="glass-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-base text-white flex items-center gap-2">
                <Bell className="w-4 h-4 text-cyan-400" /> Recent Alerts
              </h2>
              <Link to="/notifications" className="text-xs text-cyan-400 hover:underline">
                View All
              </Link>
            </div>

            {notifications.length === 0 ? (
              <p className="text-xs text-slate-400">No alerts emitted yet. All journeys nominal.</p>
            ) : (
              <div className="space-y-2.5">
                {notifications.slice(0, 5).map((n) => (
                  <div
                    key={n.notificationId}
                    className={`p-3 rounded-xl border text-xs space-y-1 ${
                      n.read
                        ? 'bg-navy-950/60 border-slate-800/80 text-slate-400'
                        : 'bg-slate-900/90 border-cyan-500/30 text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white truncate">{n.title}</span>
                      <span className="font-mono text-[10px] text-slate-500 shrink-0">
                        {formatRelativeAge(n.createdAt)}
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed line-clamp-2">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <h2 className="font-display font-semibold text-base text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-400" /> Upcoming Departures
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
                    className="flex items-center justify-between p-2.5 rounded-xl bg-navy-950/70 border border-slate-800 text-xs"
                  >
                    <div>
                      <div className="font-mono font-semibold text-white">{leg.trainNumber}</div>
                      <div className="text-[11px] text-slate-400">
                        {leg.originStationCode} → {leg.destinationStationCode} (Plat {leg.departurePlatform || 'TBD'})
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <div className="text-cyan-300">
                        {formatClock(status?.estimatedDeparture ?? leg.scheduledDeparture)}
                      </div>
                      <div className="text-[10px] text-slate-500">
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
