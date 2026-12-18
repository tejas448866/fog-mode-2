import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Clock,
  Compass,
  MapPin,
  Phone,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { api } from '../api/client';
import { InteractiveCorridorMap } from '../components/InteractiveCorridorMap';
import {
  ConfidenceBadge,
  DataSourceBadge,
  RiskBadge,
  formatClock,
  formatRelativeAge,
} from '../components/RiskBadge';
import { useFogMode } from '../context/FogModeContext';

export function JourneyMonitorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { journeys, stations, location, setLocation, refreshAll, isOffline } = useFogMode();
  const snapshot = journeys.find((j) => j.journey.journeyId === id) ?? journeys[0];

  const [locError, setLocError] = useState<string | null>(null);
  const [manualStation, setManualStation] = useState('STP');
  const [busy, setBusy] = useState(false);

  if (!snapshot) {
    return (
      <div className="glass-panel rounded-2xl p-10 text-center space-y-3">
        <Compass className="w-10 h-10 text-cyan-400 mx-auto" />
        <h2 className="font-display text-xl font-bold text-white">Journey not found</h2>
        <Link to="/dashboard" className="text-cyan-400 text-sm hover:underline">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const handleRequestGps = () => {
    setLocError(null);
    if (!navigator.geolocation) {
      setLocError('Geolocation is unavailable in this browser. Use Manual Station Mode below.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await api.updateLocation({
            consentGranted: true,
            mode: 'GPS',
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
          setLocation(res.location);
          await refreshAll();
        } catch (err) {
          setLocError((err as Error).message);
        }
      },
      () => {
        setLocError('Location permission declined. Use Manual Station Mode instead.');
      }
    );
  };

  const handleManualLocation = async () => {
    setLocError(null);
    const res = await api.updateLocation({
      consentGranted: false,
      mode: 'MANUAL',
      manualStationCode: manualStation,
    });
    setLocation(res.location);
    await refreshAll();
  };

  const handleEvaluateNow = async () => {
    if (isOffline) return;
    setBusy(true);
    try {
      await api.evaluateJourney(snapshot.journey.journeyId);
      await refreshAll();
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (isOffline) return;
    await api.deleteJourney(snapshot.journey.journeyId);
    await refreshAll();
    navigate('/dashboard');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-white">{snapshot.journey.title}</h1>
            <RiskBadge level={snapshot.journey.overallRiskLevel} />
          </div>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Last evaluated: {formatClock(snapshot.syncedAt)} ({formatRelativeAge(snapshot.syncedAt)})
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            disabled={busy || isOffline}
            onClick={() => void handleEvaluateNow()}
            className="px-3.5 py-2 rounded-xl bg-electric-600 hover:bg-electric-500 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-40"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} /> Recalculate Risk
          </button>
          <button
            disabled={isOffline}
            onClick={() => void handleDelete()}
            className="px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-300 text-xs font-semibold flex items-center gap-1 disabled:opacity-40"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete
          </button>
        </div>
      </div>

      {/* Interactive Corridor Map */}
      <InteractiveCorridorMap snapshot={snapshot} location={location} />

      {/* Passenger Location Awareness (Consent-First) */}
      <div className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
            <MapPin className="w-4 h-4" /> Passenger Location Awareness (Privacy-First)
          </div>
          <p className="text-xs text-slate-400">
            {location?.mode === 'GPS' && location.consentGranted
              ? `GPS Active: ${location.distanceToStationMeters ?? '—'}m from ${location.nearestStationCode} (~${location.estimatedWalkToStationMinutes ?? '—'} min walk).`
              : location?.mode === 'MANUAL'
                ? `Manual Station Mode: Positioned near ${location.nearestStationCode} (~${location.estimatedWalkToStationMinutes ?? 5} min walk to platform).`
                : 'GPS is disabled by default. Grant consent for live station approach ETA or use Manual Mode.'}
          </p>
          {locError && <p className="text-xs text-amber-300">{locError}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            disabled={isOffline}
            onClick={handleRequestGps}
            className="px-3 py-2 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-200 text-xs font-semibold hover:bg-cyan-500/30 disabled:opacity-40"
          >
            Enable GPS With Consent
          </button>
          <select
            value={manualStation}
            onChange={(e) => setManualStation(e.target.value)}
            className="rounded-lg bg-navy-950 border border-slate-700 px-2.5 py-2 text-xs text-slate-200"
          >
            {stations.map((s) => (
              <option key={s.stationCode} value={s.stationCode}>
                {s.stationCode}
              </option>
            ))}
          </select>
          <button
            disabled={isOffline}
            onClick={() => void handleManualLocation()}
            className="px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium hover:text-white disabled:opacity-40"
          >
            Set Manual Station
          </button>
        </div>
      </div>

      {/* Detailed Multi-Leg Timeline + Interchange Cards */}
      <div className="space-y-4">
        {snapshot.journey.legs.map((leg, idx) => {
          const st = snapshot.trainStatuses[leg.trainNumber];
          const connRisk = snapshot.riskAssessments.find((r) => r.connectionIndex === idx);
          const station = snapshot.stations[leg.destinationStationCode];

          return (
            <React.Fragment key={leg.legId}>
              <div className="glass-panel rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2.5 py-1 rounded-lg bg-blue-500/15 border border-blue-500/30 font-mono text-xs font-bold text-blue-300">
                      LEG {idx + 1} • {leg.trainNumber}
                    </span>
                    <span className="font-display font-semibold text-white">{leg.trainName}</span>
                  </div>
                  {st && (
                    <DataSourceBadge
                      source={st.dataSource}
                      offlineOverride={snapshot.isOfflineSnapshot}
                    />
                  )}
                </div>

                <div className="grid sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <div className="text-slate-400">Origin</div>
                    <div className="text-white font-semibold mt-0.5">
                      {leg.originStationName} ({leg.originStationCode})
                    </div>
                    <div className="font-mono text-cyan-300 mt-0.5">
                      Dep {formatClock(st?.estimatedDeparture ?? leg.scheduledDeparture)} • Plat{' '}
                      {leg.departurePlatform || 'TBD'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Arrival</div>
                    <div className="text-white font-semibold mt-0.5">
                      {leg.destinationStationName} ({leg.destinationStationCode})
                    </div>
                    <div className="font-mono text-cyan-300 mt-0.5">
                      Est Arr {formatClock(st?.estimatedArrival ?? leg.scheduledArrival)} • Plat{' '}
                      {leg.arrivalPlatform || 'TBD'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Live Telemetry</div>
                    <div className="text-white font-semibold mt-0.5">
                      {st?.runningState ?? 'UNKNOWN'}{' '}
                      {st && st.delayMinutes > 0 ? `(+${st.delayMinutes}m)` : ''}
                    </div>
                    <div className="text-slate-400 mt-0.5">
                      Updated {formatRelativeAge(st?.lastUpdatedAt)}
                    </div>
                  </div>
                </div>
              </div>

              {connRisk && (
                <div className="ml-4 sm:ml-8 border-l-2 border-cyan-500/40 pl-4 sm:pl-6 py-1">
                  <div className="glass-subtle rounded-2xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-amber-300" />
                        <span className="font-display font-semibold text-sm text-white">
                          Interchange at {connRisk.interchangeStationName} ({connRisk.interchangeStationCode})
                        </span>
                        {connRisk.cascadeAffected && (
                          <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-200 text-[10px] font-bold">
                            CASCADE IMPACTED
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <ConfidenceBadge level={connRisk.confidenceLevel} />
                        <RiskBadge level={connRisk.riskLevel} size="sm" />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="p-2.5 rounded-xl bg-navy-950/80 border border-slate-800">
                        <div className="text-slate-400">Available Time</div>
                        <div className="font-mono font-bold text-white text-sm">
                          {connRisk.availableConnectionMinutes} min
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-navy-950/80 border border-slate-800">
                        <div className="text-slate-400">Platform Transfer</div>
                        <div className="font-mono font-bold text-cyan-300 text-sm">
                          {connRisk.requiredTransferMinutes} min
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-navy-950/80 border border-slate-800">
                        <div className="text-slate-400">Safety Margin Left</div>
                        <div
                          className={`font-mono font-bold text-sm ${
                            connRisk.remainingBufferMinutes >= 0 ? 'text-emerald-300' : 'text-rose-400'
                          }`}
                        >
                          {connRisk.remainingBufferMinutes >= 0
                            ? `+${connRisk.remainingBufferMinutes}`
                            : connRisk.remainingBufferMinutes}{' '}
                          min
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-navy-950/80 border border-slate-800">
                        <div className="text-slate-400">Miss Probability</div>
                        <div className="font-mono font-bold text-amber-300 text-sm">
                          {connRisk.missProbability}% (±{connRisk.uncertaintyMinutes}m)
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300">{connRisk.explanation}</p>

                    {station && (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 pt-1 border-t border-slate-800/80">
                        <span>
                          Accessibility: {station.accessibilityNotes} (Crowd: {station.currentCrowdLevel} •{' '}
                          {station.crowdDataSource})
                        </span>
                        <span className="inline-flex items-center gap-1 text-cyan-300 font-mono">
                          <Phone className="w-3 h-3" /> Rail Assist: {station.railwayAssistancePhone}
                        </span>
                      </div>
                    )}

                    {connRisk.riskLevel !== 'GREEN' && (
                      <div className="flex items-center gap-2 text-xs text-amber-200">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>
                          <Link to="/routes" className="underline font-semibold text-cyan-300">
                            Inspect Alternative Recovery Routes
                          </Link>{' '}
                          or ask the{' '}
                          <Link to="/assistant" className="underline font-semibold text-cyan-300">
                            AI Travel Assistant
                          </Link>
                          .
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
