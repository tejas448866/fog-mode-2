import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Route, Sparkles, TrainFront } from 'lucide-react';
import { useFogMode } from '../context/FogModeContext';
import { isDemoMode } from '../lib/demoMode';
import { DataSourceBadge, formatTimeShort } from '../components/RiskBadges';
import TearTicket from '../components/react-bits/TearTicket';

export function RoutesPage() {
  const {
    selectedSnapshot,
    journeys,
    setSelectedJourneyId,
    recoverJourney,
    isOffline,
    setDemoDrawerOpen,
    fetchLiveRoutes,
    liveSyncing,
    liveError,
    liveQuota
  } = useFogMode();
  const navigate = useNavigate();

  const [recoveringId, setRecoveringId] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  if (!selectedSnapshot) {
    return (
      <div className="glass-panel rounded-2xl p-10 text-center text-[#0E2238]/65">
        Select a journey to inspect recovery route options.
      </div>
    );
  }

  const handleAdopt = (routeId: string) => {
    if (isOffline) return;
    setRecoveringId(routeId);
    recoverJourney(selectedSnapshot.journey.journeyId, routeId);
    setBanner('Journey successfully recovered and updated! Monitoring continues on the revised route.');
    setTimeout(() => {
      setRecoveringId(null);
      navigate(`/journeys/${selectedSnapshot.journey.journeyId}`);
    }, 850);
  };

  const routes = selectedSnapshot.alternativeRoutes;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0E2238]">
            Smart Alternative Route Finder
          </h1>
          <p className="text-sm text-[#0E2238]/65 mt-1">
            Compares expected arrival, total duration, wait time, transfers, and accessibility
            compliance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            disabled={isOffline || liveSyncing}
            onClick={() => void fetchLiveRoutes(selectedSnapshot.journey.journeyId)}
            className="px-4 py-2 rounded-xl bg-[#1B3A5C] hover:bg-[#0E2238] text-[#F8FAFC] text-xs font-bold disabled:opacity-45"
          >
            {liveSyncing ? 'Searching IRCTC...' : 'Fetch Real IRCTC Backup Trains'}
            {liveQuota?.remaining !== undefined ? ` (${liveQuota.remaining} left)` : ''}
          </button>
          <select
            value={selectedSnapshot.journey.journeyId}
            onChange={(e) => setSelectedJourneyId(e.target.value)}
            className="rounded-xl bg-white border border-[#0E2238]/15 px-3.5 py-2 text-sm text-[#0E2238]"
          >
            {journeys.map((j) => (
              <option key={j.journey.journeyId} value={j.journey.journeyId}>
                {j.journey.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {liveError && (
        <div className="p-3 rounded-xl bg-rose-100 border border-rose-300 text-rose-900 text-xs font-semibold">
          {liveError}
        </div>
      )}

      {banner && (
        <div className="p-4 rounded-xl bg-[#0D9488]/20 border border-[#0D9488]/50 text-[#0E2238] text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 shrink-0" /> {banner}
        </div>
      )}

      {routes.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center space-y-4">
          <TrainFront className="w-11 h-11 text-[#0F766E] mx-auto" />
          <h2 className="font-display text-xl font-bold text-[#0E2238]">
            {selectedSnapshot.journey.overallRiskLevel === 'GREEN'
              ? 'Current Itinerary Is Safe (GREEN)'
              : 'No Automated Alternative Routes Available'}
          </h2>
          <p className="text-sm text-[#0E2238]/65 max-w-lg mx-auto">
            {selectedSnapshot.journey.overallRiskLevel === 'GREEN'
              ? 'Alternative routes are automatically computed whenever a connection enters YELLOW, ORANGE, or RED risk.'
              : 'No verified alternative services are available right now.'}
          </p>
          {isDemoMode() && (
          <button
            onClick={() => setDemoDrawerOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-[#D97706] border border-[#B45309] text-[#F8FAFC] text-xs font-extrabold hover:bg-[#B45309]"
          >
            Simulate Delay in Demo Control Panel
          </button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {routes.map((route) => (
            <div
              key={route.routeId}
              className={`glass-panel rounded-2xl p-6 space-y-4 border ${
                route.isRecommended
                  ? 'border-[#0E2238] ring-2 ring-[#D97706]'
                  : 'border-[#0E2238]/12'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  {route.isRecommended && (
                    <span className="px-2.5 py-1 rounded-full bg-[#D97706] border border-[#B45309] text-[#F8FAFC] text-xs font-bold flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" /> RECOMMENDED ({route.recommendationScore}
                      /100)
                    </span>
                  )}
                  <span className="font-display font-bold text-lg text-[#0E2238]">
                    {route.legs.map((l) => l.trainNumber).join(' → ')}
                  </span>
                  <DataSourceBadge source={route.dataSource} />
                </div>

                <button
                  disabled={recoveringId === route.routeId || isOffline}
                  onClick={() => handleAdopt(route.routeId)}
                  className="px-4 py-2.5 rounded-xl bg-[#D97706] border border-[#B45309] text-[#F8FAFC] text-xs font-extrabold shadow-md shadow-[#D97706]/25 hover:bg-[#B45309] disabled:opacity-40"
                >
                  {recoveringId === route.routeId
                    ? 'Updating Itinerary...'
                    : 'Adopt Recovery Route'}
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#0E2238]/10">
                  <div className="text-[#0E2238]/60">Departs</div>
                  <div className="font-mono font-bold text-[#0E2238] text-sm mt-0.5">
                    {formatTimeShort(route.departureTime)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#0E2238]/10">
                  <div className="text-[#0E2238]/60">Expected Arrival</div>
                  <div className="font-mono font-bold text-[#0F766E] text-sm mt-0.5">
                    {formatTimeShort(route.expectedArrival)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#0E2238]/10">
                  <div className="text-[#0E2238]/60">Total Duration</div>
                  <div className="font-mono font-bold text-[#0E2238] text-sm mt-0.5">
                    {route.totalDurationMinutes} min
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#0E2238]/10">
                  <div className="text-[#0E2238]/60">Additional Wait</div>
                  <div className="font-mono font-bold text-amber-700 text-sm mt-0.5">
                    +{route.additionalWaitMinutes} min
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#0E2238]/10">
                  <div className="text-[#0E2238]/60">Transfers</div>
                  <div className="font-mono font-bold text-[#0E2238] text-sm mt-0.5">
                    {route.transferCount}{' '}
                    {route.interchangeStations.length > 0
                      ? `(${route.interchangeStations.join(', ')})`
                      : '(Direct)'}
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                {route.legs.map((leg, i) => (
                  <div
                    key={`${leg.trainNumber}_${i}`}
                    className="p-3 rounded-xl bg-[#F8FAFC] border border-[#0E2238]/10 text-xs flex items-center justify-between"
                  >
                    <div>
                      <div className="font-mono font-bold text-[#0E2238]">
                        {leg.trainNumber} • {leg.trainName}
                      </div>
                      <div className="text-[#0E2238]/75 mt-0.5">
                        {leg.originStationCode} → {leg.destinationStationCode} (Plat{' '}
                        {leg.departurePlatform ?? 'TBD'})
                      </div>
                    </div>
                    <div className="font-mono text-right text-[#0E2238]/80">
                      <div>{formatTimeShort(leg.scheduledDeparture)}</div>
                      <div className="text-[#0E2238]/50">
                        → {formatTimeShort(leg.scheduledArrival)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#0E2238]/10 text-xs text-[#0E2238]/85 flex items-start gap-2">
                <Route className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
                <span>{route.recommendationReason}</span>
              </div>

              {route.isRecommended && (
                <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[#0E2238]/10">
                  <div className="text-xs text-[#0E2238]/70 font-medium">
                    Or tear the digital boarding stub to adopt immediately:
                  </div>
                  <TearTicket
                    width={290}
                    height={110}
                    stubSize={86}
                    orientation="horizontal"
                    background="#FFFFFF"
                    stubBackground="#0D9488"
                    color="#0E2238"
                    border
                    borderColor="rgba(90, 62, 43,0.22)"
                    onTear={() => handleAdopt(route.routeId)}
                    stub={
                      <div className="h-full flex flex-col items-center justify-center text-center text-[#F8FAFC]">
                        <span className="font-mono text-[9px] font-bold">PULL TO</span>
                        <span className="font-display font-extrabold text-xs">ADOPT</span>
                      </div>
                    }
                  >
                    <div className="p-3 h-full flex flex-col justify-center text-[#0E2238]">
                      <div className="font-display font-extrabold text-sm">
                        {route.legs.map((l) => l.trainNumber).join(' → ')}
                      </div>
                      <div className="text-[11px] font-mono text-[#0E2238]/75">
                        ARR {formatTimeShort(route.expectedArrival)} • SCORE{' '}
                        {route.recommendationScore}
                      </div>
                    </div>
                  </TearTicket>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
