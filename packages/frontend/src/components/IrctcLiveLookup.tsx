import React, { useState } from 'react';
import { AlertCircle, Clock, GitBranch, Radio, Search, Train } from 'lucide-react';
import {
  IrctcRoutesBetweenResponse,
  IrctcTrainStatusResponse,
  api,
} from '../api/client';
import { formatClock } from './RiskBadge';

/**
 * Warm-theme Live IRCTC RapidAPI lookup widget calling the real
 * `/api/train-status` and `/api/routes-between` serverless endpoints.
 * Zero mock or fabricated fallback data is injected.
 */
export function IrctcLiveLookup() {
  const [trainNo, setTrainNo] = useState('12002');
  const [startDay, setStartDay] = useState('0');
  const [trainLoading, setTrainLoading] = useState(false);
  const [trainError, setTrainError] = useState<string | null>(null);
  const [trainResult, setTrainResult] = useState<IrctcTrainStatusResponse | null>(null);

  const [fromCode, setFromCode] = useState('AGC');
  const [toCode, setToCode] = useState('RKMP');
  const [journeyDate, setJourneyDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [routesLoading, setRoutesLoading] = useState(false);
  const [routesError, setRoutesError] = useState<string | null>(null);
  const [routesResult, setRoutesResult] = useState<IrctcRoutesBetweenResponse | null>(null);

  const handleFetchTrain = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrainLoading(true);
    setTrainError(null);
    try {
      const res = await api.irctcTrainStatus({ trainNo, startDay });
      setTrainResult(res);
    } catch (err) {
      setTrainError((err as Error).message);
      setTrainResult(null);
    } finally {
      setTrainLoading(false);
    }
  };

  const handleFetchRoutes = async (e: React.FormEvent) => {
    e.preventDefault();
    setRoutesLoading(true);
    setRoutesError(null);
    try {
      const res = await api.irctcRoutesBetween({
        from: fromCode,
        to: toCode,
        date: journeyDate,
      });
      setRoutesResult(res);
    } catch (err) {
      setRoutesError((err as Error).message);
      setRoutesResult(null);
    } finally {
      setRoutesLoading(false);
    }
  };

  return (
    <div className="glass-panel rounded-2xl p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Radio className="w-4 h-4 text-[#6B8C52]" />
          <h2 className="font-display font-semibold text-base text-[#2E1D13]">
            Live IRCTC RapidAPI Telemetry Check
          </h2>
        </div>
        <span className="px-2 py-0.5 rounded-md bg-[#EBF2E4] border border-[#6B8C52]/40 text-[10px] font-mono text-[#465F33] font-semibold">
          RAPIDAPI LIVE
        </span>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Train Status Lookup */}
        <div className="rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] p-4 space-y-3">
          <div className="text-xs font-semibold text-[#3B2619] flex items-center gap-1.5">
            <Train className="w-3.5 h-3.5 text-[#D5851F]" /> Live Train Status
          </div>

          <form onSubmit={handleFetchTrain} className="grid grid-cols-12 gap-2">
            <input
              value={trainNo}
              onChange={(e) => setTrainNo(e.target.value)}
              placeholder="Train No."
              aria-label="IRCTC Train Number"
              className="col-span-5 rounded-lg bg-[#FFFDF9] border border-[#CFC3B1] px-3 py-2 text-xs font-mono text-[#3B2619] focus:border-[#D5851F] focus:outline-none"
            />
            <select
              value={startDay}
              onChange={(e) => setStartDay(e.target.value)}
              aria-label="Train Start Day"
              className="col-span-4 rounded-lg bg-[#FFFDF9] border border-[#CFC3B1] px-2 py-2 text-xs text-[#3B2619]"
            >
              <option value="0">Today (0)</option>
              <option value="1">Yesterday (1)</option>
              <option value="2">2 Days Ago (2)</option>
            </select>
            <button
              type="submit"
              disabled={trainLoading}
              className="col-span-3 rounded-lg warm-button-primary text-xs font-semibold flex items-center justify-center gap-1 disabled:opacity-50"
            >
              <Search className="w-3.5 h-3.5" />
              {trainLoading ? '...' : 'Check'}
            </button>
          </form>

          {trainError && (
            <div className="p-2.5 rounded-lg bg-[#FBEAEA] border border-[#B83B3B]/40 text-[#8E2626] text-[11px] flex items-start gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{trainError}</span>
            </div>
          )}

          {trainResult?.train && (
            <div className="p-3 rounded-lg bg-[#FFFDF9] border border-[#DDD3C4] space-y-1.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono font-bold text-[#2E1D13]">
                  {trainResult.train.trainNumber} • {trainResult.train.trainName}
                </span>
                <span
                  className={`font-mono font-bold ${
                    trainResult.train.delayMinutes > 0 ? 'text-[#B86E14]' : 'text-[#465F33]'
                  }`}
                >
                  {trainResult.train.delayMinutes > 0
                    ? `+${trainResult.train.delayMinutes}m delay`
                    : 'ON TIME'}
                </span>
              </div>
              <div className="text-[11px] text-[#5A3E2B]">
                {trainResult.train.sourceStationCode} → {trainResult.train.destinationStationCode}
                {trainResult.train.currentStationName && (
                  <> · Current: <strong>{trainResult.train.currentStationName}</strong></>
                )}
                {trainResult.train.platform && <> · Plat {trainResult.train.platform}</>}
              </div>
              <div className="flex flex-wrap gap-3 text-[10px] font-mono text-[#765B47]">
                <span>Stops: {trainResult.train.stops.length}</span>
                <span>{trainResult.cached ? 'Cached' : 'Fresh'}</span>
                {trainResult.quota?.remaining !== undefined && (
                  <span>
                    Quota: {trainResult.quota.remaining}
                    {trainResult.quota.limit !== undefined ? `/${trainResult.quota.limit}` : ''}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Routes Between Stations Lookup */}
        <div className="rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] p-4 space-y-3">
          <div className="text-xs font-semibold text-[#3B2619] flex items-center gap-1.5">
            <GitBranch className="w-3.5 h-3.5 text-[#6B8C52]" /> Trains Between Stations
          </div>

          <form onSubmit={handleFetchRoutes} className="grid grid-cols-12 gap-2">
            <input
              value={fromCode}
              onChange={(e) => setFromCode(e.target.value)}
              placeholder="From"
              aria-label="Origin Station Code"
              className="col-span-3 rounded-lg bg-[#FFFDF9] border border-[#CFC3B1] px-2.5 py-2 text-xs font-mono uppercase text-[#3B2619] focus:border-[#D5851F] focus:outline-none"
            />
            <input
              value={toCode}
              onChange={(e) => setToCode(e.target.value)}
              placeholder="To"
              aria-label="Destination Station Code"
              className="col-span-3 rounded-lg bg-[#FFFDF9] border border-[#CFC3B1] px-2.5 py-2 text-xs font-mono uppercase text-[#3B2619] focus:border-[#D5851F] focus:outline-none"
            />
            <input
              type="date"
              value={journeyDate}
              onChange={(e) => setJourneyDate(e.target.value)}
              aria-label="Journey Date"
              className="col-span-3 rounded-lg bg-[#FFFDF9] border border-[#CFC3B1] px-1.5 py-2 text-[11px] font-mono text-[#3B2619]"
            />
            <button
              type="submit"
              disabled={routesLoading}
              className="col-span-3 rounded-lg bg-[#6B8C52] hover:bg-[#567540] text-[#FFFDF9] text-xs font-semibold flex items-center justify-center gap-1 disabled:opacity-50"
            >
              <Search className="w-3.5 h-3.5" />
              {routesLoading ? '...' : 'Find'}
            </button>
          </form>

          {routesError && (
            <div className="p-2.5 rounded-lg bg-[#FBEAEA] border border-[#B83B3B]/40 text-[#8E2626] text-[11px] flex items-start gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{routesError}</span>
            </div>
          )}

          {routesResult && (
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
              <div className="text-[10px] font-mono text-[#765B47] flex flex-wrap gap-3">
                <span>Found: {routesResult.routes.length}</span>
                <span>{routesResult.cached ? 'Cached' : 'Fresh'}</span>
                {routesResult.quota?.remaining !== undefined && (
                  <span>
                    Quota: {routesResult.quota.remaining}
                    {routesResult.quota.limit !== undefined ? `/${routesResult.quota.limit}` : ''}
                  </span>
                )}
              </div>
              {routesResult.routes.slice(0, 4).map((r) => (
                <div
                  key={r.routeId}
                  className="p-2.5 rounded-lg bg-[#FFFDF9] border border-[#DDD3C4] flex items-center justify-between gap-2 text-[11px]"
                >
                  <div className="min-w-0">
                    <div className="font-mono font-bold text-[#2E1D13] truncate">
                      {r.legs[0]?.trainNumber} · {r.legs[0]?.trainName}
                    </div>
                    <div className="text-[#765B47] text-[10px] flex items-center gap-1">
                      <Clock className="w-2.5 h-2.5" />
                      {formatClock(r.departureTime)} → {formatClock(r.expectedArrival)} ({r.totalDurationMinutes}m)
                    </div>
                  </div>
                  <span className="px-1.5 py-0.5 rounded bg-[#EBF2E4] border border-[#6B8C52]/35 text-[#465F33] font-mono font-bold shrink-0">
                    {r.recommendationScore}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
