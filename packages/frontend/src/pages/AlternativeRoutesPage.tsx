import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Clock, GitBranch, ShieldCheck, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import { DataSourceBadge, formatClock } from '../components/RiskBadge';
import { useFogMode } from '../context/FogModeContext';

export function AlternativeRoutesPage() {
  const { selectedSnapshot, journeys, setSelectedJourneyId, refreshAll, isOffline, setDemoDrawerOpen } =
    useFogMode();
  const navigate = useNavigate();
  const [adoptingId, setAdoptingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleAdopt = async (routeId: string) => {
    if (!selectedSnapshot || isOffline) return;
    setAdoptingId(routeId);
    setFeedback(null);
    try {
      await api.recoverJourney(selectedSnapshot.journey.journeyId, routeId);
      await refreshAll();
      setFeedback('Journey successfully recovered and updated! Monitoring continues on the revised route.');
      setTimeout(() => navigate(`/journeys/${selectedSnapshot.journey.journeyId}`), 900);
    } catch (err) {
      setFeedback(`Error: ${(err as Error).message}`);
    } finally {
      setAdoptingId(null);
    }
  };

  if (!selectedSnapshot) {
    return (
      <div className="glass-panel rounded-2xl p-10 text-center text-slate-400">
        Select a journey to inspect recovery route options.
      </div>
    );
  }

  const routes = selectedSnapshot.alternativeRoutes;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Smart Alternative Route Finder
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Compares expected arrival, total duration, wait time, transfers, and accessibility compliance.
          </p>
        </div>

        <select
          value={selectedSnapshot.journey.journeyId}
          onChange={(e) => setSelectedJourneyId(e.target.value)}
          className="rounded-xl bg-navy-900 border border-slate-700 px-3.5 py-2 text-sm text-white"
        >
          {journeys.map((j) => (
            <option key={j.journey.journeyId} value={j.journey.journeyId}>
              {j.journey.title}
            </option>
          ))}
        </select>
      </div>

      {feedback && (
        <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-200 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 shrink-0" /> {feedback}
        </div>
      )}

      {routes.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center space-y-4">
          <ShieldCheck className="w-11 h-11 text-emerald-400 mx-auto" />
          <h2 className="font-display text-xl font-bold text-white">
            {selectedSnapshot.journey.overallRiskLevel === 'GREEN'
              ? 'Current Itinerary Is Safe (GREEN)'
              : 'No Automated Alternative Routes Available'}
          </h2>
          <p className="text-sm text-slate-400 max-w-lg mx-auto">
            {selectedSnapshot.journey.overallRiskLevel === 'GREEN'
              ? 'Alternative routes are automatically computed whenever a connection enters YELLOW, ORANGE, or RED risk. Use the Demo Control Panel to inject a delay and test instant recovery.'
              : 'No verified alternative services are available for this corridor right now. Please contact station railway assistance.'}
          </p>
          <button
            onClick={() => setDemoDrawerOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 text-xs font-semibold"
          >
            Simulate Delay in Demo Control Panel
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {routes.map((route) => (
            <div
              key={route.routeId}
              className={`glass-panel rounded-2xl p-6 space-y-4 border ${
                route.isRecommended ? 'border-cyan-400/50 ring-1 ring-cyan-400/20' : 'border-slate-800'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  {route.isRecommended && (
                    <span className="px-2.5 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-xs font-bold flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" /> RECOMMENDED ({route.recommendationScore}/100)
                    </span>
                  )}
                  <span className="font-display font-bold text-lg text-white">
                    {route.legs.map((l) => l.trainNumber).join(' → ')}
                  </span>
                  <DataSourceBadge source={route.dataSource} />
                </div>

                <button
                  disabled={adoptingId === route.routeId || isOffline}
                  onClick={() => void handleAdopt(route.routeId)}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white text-xs font-semibold shadow-lg shadow-cyan-500/20 hover:brightness-110 disabled:opacity-40"
                >
                  {adoptingId === route.routeId ? 'Updating Itinerary...' : 'Adopt Recovery Route'}
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-navy-950/75 border border-slate-800">
                  <div className="text-slate-400">Departs</div>
                  <div className="font-mono font-bold text-white text-sm mt-0.5">
                    {formatClock(route.departureTime)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-navy-950/75 border border-slate-800">
                  <div className="text-slate-400">Expected Arrival</div>
                  <div className="font-mono font-bold text-emerald-300 text-sm mt-0.5">
                    {formatClock(route.expectedArrival)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-navy-950/75 border border-slate-800">
                  <div className="text-slate-400">Total Duration</div>
                  <div className="font-mono font-bold text-white text-sm mt-0.5">
                    {route.totalDurationMinutes} min
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-navy-950/75 border border-slate-800">
                  <div className="text-slate-400">Additional Wait</div>
                  <div className="font-mono font-bold text-amber-300 text-sm mt-0.5">
                    +{route.additionalWaitMinutes} min
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-navy-950/75 border border-slate-800">
                  <div className="text-slate-400">Transfers</div>
                  <div className="font-mono font-bold text-cyan-300 text-sm mt-0.5">
                    {route.transferCount}{' '}
                    {route.interchangeStations.length > 0
                      ? `(${route.interchangeStations.join(', ')})`
                      : '(Direct)'}
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                {route.legs.map((l, idx) => (
                  <div
                    key={`${l.trainNumber}_${idx}`}
                    className="p-3 rounded-xl bg-navy-950/60 border border-slate-800/80 text-xs flex items-center justify-between"
                  >
                    <div>
                      <div className="font-mono font-bold text-cyan-300">
                        {l.trainNumber} • {l.trainName}
                      </div>
                      <div className="text-slate-300 mt-0.5">
                        {l.originStationCode} → {l.destinationStationCode} (Plat {l.platform || 'TBD'})
                      </div>
                    </div>
                    <div className="font-mono text-right text-slate-300">
                      <div>{formatClock(l.scheduledDeparture)}</div>
                      <div className="text-slate-500">→ {formatClock(l.scheduledArrival)}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900/75 border border-slate-800 text-xs text-slate-300 flex items-start gap-2">
                <GitBranch className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <span>{route.recommendationReason}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
