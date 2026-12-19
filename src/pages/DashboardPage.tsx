import React from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Bell,
  Clock,
  PauseCircle,
  PlayCircle,
  PlusCircle,
  Radar,
  Route,
  Sliders,
  TrainFront
} from 'lucide-react';
import { useFogMode } from '../context/FogModeContext';
import {
  DataSourceBadge,
  RiskBadge,
  formatRelativeAge,
  formatTimeShort
} from '../components/RiskBadges';
import { LiveConnectionChecker } from '../components/LiveConnectionChecker';
import SpotlightCard from '../components/react-bits/SpotlightCard';
import CountUp from '../components/react-bits/CountUp';
import SplitFlapText from '../components/react-bits/SplitFlapText';
import { isDemoMode } from '../lib/demoMode';

export function DashboardPage() {
  const {
    journeys,
    notifications,
    unreadCount,
    selectedJourneyId,
    setSelectedJourneyId,
    setDemoDrawerOpen,
    toggleMonitoring,
    isOffline
  } = useFogMode();

  const atRiskCount = journeys.filter((j) => j.journey.overallRiskLevel !== 'GREEN').length;
  const recoveryOptions = journeys.reduce((acc, j) => acc + j.alternativeRoutes.length, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0E2238]">
            Journey Protection Command Center
          </h1>
          <p className="text-sm text-[#0E2238]/65 mt-1">
            Real-time multi-train connection health, delay propagation & recovery readiness.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isDemoMode() && (
          <button
            onClick={() => setDemoDrawerOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-white border border-[#0E2238]/15 text-[#0E2238] text-xs font-bold hover:bg-[#F8FAFC] flex items-center gap-2 shadow-sm"
          >
            <Sliders className="w-4 h-4 text-[#0F766E]" />
            Simulate Delay / Outage
          </button>
          )}
          <Link
            to="/journeys/new"
            className="px-4 py-2.5 rounded-xl bg-[#D97706] text-[#F8FAFC] border border-[#B45309] text-xs font-extrabold shadow-md shadow-[#D97706]/25 hover:bg-[#B45309] flex items-center gap-2"
          >
            <PlusCircle className="w-4 h-4" />
            Add Protected Journey
          </Link>
        </div>
      </div>

      {/* Real-Time Train + Interchange Connection Delay Checker & Alert */}
      <LiveConnectionChecker />

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <SpotlightCard
          theme="light"
          className="!bg-white !border-[#0E2238]/10 !rounded-2xl p-4 shadow-sm"
          spotlightColor="rgba(135, 169, 107, 0.24)"
        >
          <div className="text-xs text-[#0E2238]/65 font-medium flex items-center justify-between">
            Active Journeys <Radar className="w-4 h-4 text-[#0F766E]" />
          </div>
          <div className="font-display text-3xl font-extrabold text-[#0E2238] mt-2">
            <CountUp to={journeys.length} duration={0.6} />
          </div>
          <div className="text-[11px] text-[#0E2238]/55 mt-1">
            {journeys.filter((j) => j.journey.monitoringEnabled).length} actively monitored
          </div>
        </SpotlightCard>

        <SpotlightCard
          theme="light"
          className="!bg-white !border-[#0E2238]/10 !rounded-2xl p-4 shadow-sm"
          spotlightColor="rgba(245, 158, 11, 0.2)"
        >
          <div className="text-xs text-[#0E2238]/65 font-medium flex items-center justify-between">
            Connections At Risk <Activity className="w-4 h-4 text-amber-600" />
          </div>
          <div className="font-display text-3xl font-extrabold text-[#0E2238] mt-2">
            <CountUp to={atRiskCount} duration={0.6} />
          </div>
          <div className="text-[11px] text-[#0E2238]/55 mt-1">
            {atRiskCount === 0 ? 'All buffers nominal' : 'Immediate attention advised'}
          </div>
        </SpotlightCard>

        <SpotlightCard
          theme="light"
          className="!bg-white !border-[#0E2238]/10 !rounded-2xl p-4 shadow-sm"
          spotlightColor="rgba(135, 169, 107, 0.24)"
        >
          <div className="text-xs text-[#0E2238]/65 font-medium flex items-center justify-between">
            Recovery Options <Route className="w-4 h-4 text-[#0F766E]" />
          </div>
          <div className="font-display text-3xl font-extrabold text-[#0E2238] mt-2">
            <CountUp to={recoveryOptions} duration={0.6} />
          </div>
          <div className="text-[11px] text-[#0E2238]/55 mt-1">Ready for instant rebooking</div>
        </SpotlightCard>

        <SpotlightCard
          theme="light"
          className="!bg-white !border-[#0E2238]/10 !rounded-2xl p-4 shadow-sm"
          spotlightColor="rgba(225, 29, 72, 0.16)"
        >
          <div className="text-xs text-[#0E2238]/65 font-medium flex items-center justify-between">
            Unread Alerts <Bell className="w-4 h-4 text-rose-600" />
          </div>
          <div className="font-display text-3xl font-extrabold text-[#0E2238] mt-2">
            <CountUp to={unreadCount} duration={0.6} />
          </div>
          <div className="text-[11px] text-[#0E2238]/55 mt-1">Hysteresis-filtered</div>
        </SpotlightCard>
      </div>

      {/* Live Split-Flap Status Ticker */}
      <div className="rounded-2xl px-4 py-3 bg-[#0E2238] text-[#EEF2F7] flex flex-wrap items-center justify-between gap-4 shadow-lg shadow-[#0E2238]/15">
        <div className="flex items-center gap-2 text-xs font-mono text-[#F59E0B]">
          <TrainFront className="w-4 h-4" />
          LIVE CORRIDOR BOARD
        </div>
        <SplitFlapText
          words={journeys.map(
            (j) =>
              `${j.journey.legs[0]?.trainNumber ?? 'RAIL'} ${j.journey.overallRiskLevel}`
          )}
          fontSize={16}
          tileColor="#1B3A5C"
          textColor="#F8FAFC"
          gap={3}
          padTo={16}
          cycleDelay={3500}
        />
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-[#0E2238]">Monitored Journeys</h2>
          </div>

          {journeys.length === 0 ? (
            <div className="glass-panel rounded-2xl p-10 text-center space-y-3">
              <TrainFront className="w-10 h-10 text-[#0F766E] mx-auto" />
              <h3 className="font-display text-lg font-bold text-[#0E2238]">No journeys yet</h3>
              <p className="text-sm text-[#0E2238]/65">
                Create a multi-train journey to activate live connection risk protection.
              </p>
              <Link
                to="/journeys/new"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#D97706] text-[#F8FAFC] text-sm font-bold"
              >
                <PlusCircle className="w-4 h-4" /> Build First Journey
              </Link>
            </div>
          ) : (
            journeys.map((snap) => {
              const j = snap.journey;
              const isSelected = j.journeyId === selectedJourneyId;
              const firstRisk = snap.riskAssessments[0];

              return (
                <div
                  key={j.journeyId}
                  onClick={() => setSelectedJourneyId(j.journeyId)}
                  className={`glass-panel rounded-2xl p-5 space-y-4 cursor-pointer transition border ${
                    isSelected
                      ? 'border-[#0E2238] ring-2 ring-[#D97706]'
                      : 'border-[#0E2238]/10 hover:border-[#0E2238]/30'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display font-bold text-base text-[#0E2238]">
                          {j.title}
                        </h3>
                        <RiskBadge level={j.overallRiskLevel} size="sm" />
                        {j.status === 'RECOVERED' && (
                          <span className="px-2 py-0.5 rounded-full bg-[#D97706] text-[#F8FAFC] text-[10px] font-bold">
                            RECOVERED ROUTE
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#0E2238]/60 mt-1 flex items-center gap-3">
                        <span>{j.legs.length} train legs</span>
                        <span>•</span>
                        <span>Updated {formatRelativeAge(snap.syncedAt)}</span>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        disabled={isOffline}
                        onClick={() => toggleMonitoring(j.journeyId)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#EEF2F7] border border-[#0E2238]/15 text-xs font-semibold text-[#0E2238] hover:bg-[#DCE6F2] flex items-center gap-1.5 disabled:opacity-40"
                      >
                        {j.monitoringEnabled ? (
                          <>
                            <PauseCircle className="w-3.5 h-3.5 text-[#0F766E]" />
                            Monitoring On
                          </>
                        ) : (
                          <>
                            <PlayCircle className="w-3.5 h-3.5 text-[#0E2238]/50" />
                            Paused
                          </>
                        )}
                      </button>
                      <Link
                        to={`/journeys/${j.journeyId}`}
                        className="px-3 py-1.5 rounded-lg bg-[#0E2238] hover:bg-[#1B3A5C] text-[#F59E0B] text-xs font-bold flex items-center gap-1"
                      >
                        Inspect <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {j.legs.map((leg) => {
                      const st = snap.trainStatuses[leg.trainNumber];
                      return (
                        <div
                          key={leg.legId}
                          className="rounded-xl bg-[#F8FAFC] border border-[#0E2238]/10 p-3 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-xs font-bold text-[#0E2238]">
                              {leg.trainNumber}
                            </span>
                            {st && (
                              <DataSourceBadge
                                source={st.dataSource}
                                offlineOverride={snap.isOfflineSnapshot}
                              />
                            )}
                          </div>
                          <div className="text-xs font-medium text-[#0E2238]/80 truncate">
                            {leg.originStationCode} → {leg.destinationStationCode}
                          </div>
                          <div className="flex items-center justify-between text-[11px] font-mono text-[#0E2238]/65">
                            <span>
                              Dep {formatTimeShort(st?.estimatedDeparture ?? leg.scheduledDeparture)}
                            </span>
                            <span
                              className={
                                st?.runningState === 'CANCELLED'
                                  ? 'text-rose-600 font-bold'
                                  : st && st.delayMinutes > 0
                                  ? 'text-amber-700 font-bold'
                                  : 'text-[#0F766E] font-bold'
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

                  {firstRisk && (
                    <div className="text-xs text-[#0E2238]/85 bg-[#F8FAFC] rounded-xl px-3.5 py-2.5 border border-[#0E2238]/10 flex flex-wrap items-center justify-between gap-2">
                      <span>{firstRisk.explanation}</span>
                      <span className="font-mono font-bold text-[#0E2238] bg-[#0D9488]/20 px-2 py-0.5 rounded shrink-0">
                        Miss Risk: {firstRisk.missProbability}%
                      </span>
                    </div>
                  )}

                  {snap.alternativeRoutes.length > 0 && (
                    <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#0D9488]/20 border border-[#0D9488]/50 text-xs">
                      <span className="text-[#0E2238] font-semibold">
                        {snap.alternativeRoutes.length} alternative recovery route(s) available
                      </span>
                      <Link to="/routes" className="text-[#0E2238] font-extrabold hover:underline">
                        View Options →
                      </Link>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="lg:col-span-4 space-y-5">
          <div className="glass-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-[#0E2238] flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#0F766E]" /> Recent Alerts
              </h2>
              <Link to="/notifications" className="text-xs font-semibold text-[#0E2238] hover:underline">
                View All
              </Link>
            </div>
            {notifications.length === 0 ? (
              <p className="text-xs text-[#0E2238]/60">
                No alerts emitted yet. All journeys nominal.
              </p>
            ) : (
              <div className="space-y-2.5">
                {notifications.slice(0, 5).map((n) => (
                  <div
                    key={n.notificationId}
                    className={`p-3 rounded-xl border text-xs space-y-1 ${
                      n.read
                        ? 'bg-[#F8FAFC] border-[#0E2238]/10 text-[#0E2238]/60'
                        : 'bg-white border-[#0D9488]/50 text-[#0E2238] shadow-sm'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#0E2238] truncate">{n.title}</span>
                      <span className="font-mono text-[10px] text-[#0E2238]/50 shrink-0">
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
            <h2 className="font-display font-bold text-base text-[#0E2238] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#0E2238]" /> Upcoming Departures
            </h2>
            <div className="space-y-2">
              {journeys
                .flatMap((j) =>
                  j.journey.legs.map((leg) => ({
                    leg,
                    status: j.trainStatuses[leg.trainNumber]
                  }))
                )
                .slice(0, 5)
                .map(({ leg, status }) => (
                  <div
                    key={leg.legId}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[#F8FAFC] border border-[#0E2238]/10 text-xs"
                  >
                    <div>
                      <div className="font-mono font-bold text-[#0E2238]">
                        {leg.trainNumber}
                      </div>
                      <div className="text-[11px] text-[#0E2238]/60">
                        {leg.originStationCode} → {leg.destinationStationCode} (Plat{' '}
                        {leg.departurePlatform || 'TBD'})
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <div className="text-[#0E2238] font-bold">
                        {formatTimeShort(status?.estimatedDeparture ?? leg.scheduledDeparture)}
                      </div>
                      <div className="text-[10px] text-[#0F766E] font-semibold">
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
