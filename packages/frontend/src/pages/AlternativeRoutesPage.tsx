import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, GitBranch, Radio, ShieldCheck, Sparkles } from 'lucide-react';
import { IrctcRouteOption, api } from '../api/client';
import { JourneyRecoveryTimeline } from '../components/JourneyRecoveryTimeline';
import { DataSourceBadge, formatClock } from '../components/RiskBadge';
import { useFogMode } from '../context/FogModeContext';

export function AlternativeRoutesPage() {
  const {
    selectedSnapshot,
    journeys,
    notifications,
    setSelectedJourneyId,
    refreshAll,
    isOffline,
    setDemoDrawerOpen,
  } = useFogMode();
  const navigate = useNavigate();
  const [adoptingId, setAdoptingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [irctcFrom, setIrctcFrom] = useState('AGC');
  const [irctcTo, setIrctcTo] = useState('RKMP');
  const [irctcBusy, setIrctcBusy] = useState(false);
  const [irctcError, setIrctcError] = useState<string | null>(null);
  const [irctcRoutes, setIrctcRoutes] = useState<IrctcRouteOption[]>([]);
  const [irctcMeta, setIrctcMeta] = useState<string | null>(null);

  const handleFetchIrctcBackups = async () => {
    setIrctcBusy(true);
    setIrctcError(null);
    setIrctcMeta(null);
    try {
      const res = await api.irctcRoutesBetween({ from: irctcFrom, to: irctcTo });
      setIrctcRoutes(res.routes);
      const quotaNote =
        res.quota?.remaining !== undefined ? ` · Quota remaining: ${res.quota.remaining}` : '';
      setIrctcMeta(`${res.routes.length} IRCTC backup train(s) · ${res.cached ? 'Cached' : 'Live fetch'}${quotaNote}`);
    } catch (err) {
      setIrctcError((err as Error).message);
      setIrctcRoutes([]);
    } finally {
      setIrctcBusy(false);
    }
  };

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
      <div className="glass-panel rounded-2xl p-10 text-center text-[#765B47]">
        Select a journey to inspect recovery route options.
      </div>
    );
  }

  const routes = selectedSnapshot.alternativeRoutes;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#2E1D13]">
            Smart Alternative Route Finder
          </h1>
          <p className="text-sm text-[#5A3E2B] mt-1">
            Compares expected arrival, total duration, wait time, transfers, and accessibility compliance.
          </p>
        </div>

        <select
          value={selectedSnapshot.journey.journeyId}
          onChange={(e) => setSelectedJourneyId(e.target.value)}
          className="rounded-xl bg-[#FFFDF9] border border-[#CFC3B1] px-3.5 py-2 text-sm text-[#3B2619]"
        >
          {journeys.map((j) => (
            <option key={j.journey.journeyId} value={j.journey.journeyId}>
              {j.journey.title}
            </option>
          ))}
        </select>
      </div>

      {feedback && (
        <div className="p-4 rounded-xl bg-[#EBF2E4] border border-[#6B8C52]/40 text-[#465F33] text-sm flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-5 h-5 shrink-0" /> {feedback}
        </div>
      )}

      <JourneyRecoveryTimeline
        snapshot={selectedSnapshot}
        notifications={notifications}
        heading="AI Journey Recovery Status"
      />

      {/* Live IRCTC Backup Trains Lookup (/api/routes-between) */}
      <div className="glass-panel rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-[#6B8C52]" />
            <h2 className="font-display font-semibold text-sm text-[#2E1D13]">
              Real IRCTC Backup Trains
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={irctcFrom}
              onChange={(e) => setIrctcFrom(e.target.value)}
              placeholder="From"
              aria-label="IRCTC Backup From Station"
              className="w-20 rounded-lg bg-[#FFFDF9] border border-[#CFC3B1] px-2.5 py-1.5 text-xs font-mono uppercase text-[#3B2619]"
            />
            <span className="text-xs text-[#765B47]">→</span>
            <input
              value={irctcTo}
              onChange={(e) => setIrctcTo(e.target.value)}
              placeholder="To"
              aria-label="IRCTC Backup To Station"
              className="w-20 rounded-lg bg-[#FFFDF9] border border-[#CFC3B1] px-2.5 py-1.5 text-xs font-mono uppercase text-[#3B2619]"
            />
            <button
              type="button"
              disabled={irctcBusy}
              onClick={() => void handleFetchIrctcBackups()}
              className="px-3.5 py-1.5 rounded-lg bg-[#6B8C52] hover:bg-[#567540] text-[#FFFDF9] text-xs font-semibold disabled:opacity-50"
            >
              {irctcBusy ? 'Fetching...' : 'Fetch Real IRCTC Backup Trains'}
            </button>
          </div>
        </div>
        {irctcError && (
          <div className="p-2.5 rounded-lg bg-[#FBEAEA] border border-[#B83B3B]/40 text-xs text-[#8E2626]">
            {irctcError}
          </div>
        )}
        {irctcMeta && (
          <div className="text-[11px] font-mono text-[#465F33]">{irctcMeta}</div>
        )}
        {irctcRoutes.length > 0 && (
          <div className="grid sm:grid-cols-2 gap-2.5">
            {irctcRoutes.map((r) => (
              <div
                key={r.routeId}
                className="p-3 rounded-xl bg-[#FAF7F2] border border-[#DDD3C4] space-y-1 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-[#2E1D13]">
                    {r.legs[0]?.trainNumber} · {r.legs[0]?.trainName}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-[#EBF2E4] border border-[#6B8C52]/35 text-[#465F33] text-[10px] font-mono font-bold">
                    LIVE ({r.recommendationScore})
                  </span>
                </div>
                <div className="text-[11px] text-[#5A3E2B]">
                  {r.legs[0]?.originStationCode} → {r.legs[0]?.destinationStationCode} ·{' '}
                  {formatClock(r.departureTime)} → {formatClock(r.expectedArrival)} ({r.totalDurationMinutes}m)
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {routes.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center space-y-4">
          <ShieldCheck className="w-11 h-11 text-[#6B8C52] mx-auto" />
          <h2 className="font-display text-xl font-bold text-[#2E1D13]">
            {selectedSnapshot.journey.overallRiskLevel === 'GREEN'
              ? 'Current Itinerary Is Safe (GREEN)'
              : 'No Automated Alternative Routes Available'}
          </h2>
          <p className="text-sm text-[#5A3E2B] max-w-lg mx-auto">
            {selectedSnapshot.journey.overallRiskLevel === 'GREEN'
              ? 'Alternative routes are automatically computed whenever a connection enters YELLOW, ORANGE, or RED risk. Use the Demo Control Panel to inject a delay and test instant recovery.'
              : 'No verified alternative services are available for this corridor right now. Please contact station railway assistance.'}
          </p>
          <button
            onClick={() => setDemoDrawerOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-[#FBF0DD] border border-[#D5851F]/45 text-[#9B5A0E] text-xs font-semibold hover:bg-[#F5E3C2]"
          >
            Simulate Delay in Demo Control Panel
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {routes.map((route) => (
            <div
              key={route.routeId}
              className={`glass-panel holo-sheen rounded-2xl p-6 space-y-4 border ${
                route.isRecommended
                  ? 'border-[#6B8C52]/65 ring-1 ring-[#6B8C52]/20'
                  : 'border-[#E5DDD0]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  {route.isRecommended && (
                    <span className="px-2.5 py-1 rounded-full bg-[#EBF2E4] border border-[#6B8C52]/40 text-[#465F33] text-xs font-bold flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" /> RECOMMENDED ({route.recommendationScore}/100)
                    </span>
                  )}
                  <span className="font-display font-bold text-lg text-[#2E1D13]">
                    {route.legs.map((l) => l.trainNumber).join(' → ')}
                  </span>
                  <DataSourceBadge source={route.dataSource} />
                </div>

                <button
                  disabled={adoptingId === route.routeId || isOffline}
                  onClick={() => void handleAdopt(route.routeId)}
                  className="px-4 py-2.5 rounded-xl warm-button-amber text-xs font-semibold disabled:opacity-40"
                >
                  {adoptingId === route.routeId ? 'Updating Itinerary...' : 'Adopt Recovery Route'}
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  <div className="text-[#765B47]">Departs</div>
                  <div className="font-mono font-bold text-[#2E1D13] text-sm mt-0.5">
                    {formatClock(route.departureTime)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  <div className="text-[#765B47]">Expected Arrival</div>
                  <div className="font-mono font-bold text-[#465F33] text-sm mt-0.5">
                    {formatClock(route.expectedArrival)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  <div className="text-[#765B47]">Total Duration</div>
                  <div className="font-mono font-bold text-[#2E1D13] text-sm mt-0.5">
                    {route.totalDurationMinutes} min
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  <div className="text-[#765B47]">Additional Wait</div>
                  <div className="font-mono font-bold text-[#B86E14] text-sm mt-0.5">
                    +{route.additionalWaitMinutes} min
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  <div className="text-[#765B47]">Transfers</div>
                  <div className="font-mono font-bold text-[#462E1F] text-sm mt-0.5">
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
                    className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] text-xs flex items-center justify-between"
                  >
                    <div>
                      <div className="font-mono font-bold text-[#3B2619]">
                        {l.trainNumber} • {l.trainName}
                      </div>
                      <div className="text-[#5A3E2B] mt-0.5">
                        {l.originStationCode} → {l.destinationStationCode} (Plat {l.platform || 'TBD'})
                      </div>
                    </div>
                    <div className="font-mono text-right text-[#5A3E2B]">
                      <div className="font-semibold text-[#3B2619]">{formatClock(l.scheduledDeparture)}</div>
                      <div className="text-[#765B47]">→ {formatClock(l.scheduledArrival)}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] font-mono text-[#765B47]">
                  <span>Recovery Suitability Score</span>
                  <span className="text-[#465F33] font-bold">{route.recommendationScore}/100</span>
                </div>
                <div className="h-2 rounded-full bg-[#EAE2D5] border border-[#DDD3C4] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#6B8C52] to-[#D5851F] transition-all duration-700"
                    style={{ width: `${Math.max(4, Math.min(100, route.recommendationScore))}%` }}
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F4F0E8] border border-[#DDD3C4] text-xs text-[#5A3E2B] flex items-start gap-2">
                <GitBranch className="w-4 h-4 text-[#6B8C52] shrink-0 mt-0.5" />
                <span>{route.recommendationReason}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
