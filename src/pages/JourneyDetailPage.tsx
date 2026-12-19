import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Clock,
  MapPin,
  Phone,
  Radar,
  RefreshCw,
  Trash2
} from 'lucide-react';
import { useFogMode } from '../context/FogModeContext';
import { CorridorMap } from '../components/CorridorMap';
import {
  ConfidenceBadge,
  DataSourceBadge,
  RiskBadge,
  formatRelativeAge,
  formatTimeShort
} from '../components/RiskBadges';

export function JourneyDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    journeys,
    stations,
    location,
    updateLocationGPS,
    updateLocationManual,
    refreshAll,
    deleteJourney,
    isOffline,
    syncLiveTrain,
    liveSyncing,
    liveError
  } = useFogMode();

  const snapshot = journeys.find((j) => j.journey.journeyId === id) ?? journeys[0];
  const [locError, setLocError] = useState<string | null>(null);
  const [manualStation, setManualStation] = useState('STP');

  if (!snapshot) {
    return (
      <div className="glass-panel rounded-2xl p-10 text-center space-y-3">
        <Radar className="w-10 h-10 text-[#0F766E] mx-auto" />
        <h2 className="font-display text-xl font-bold text-[#0E2238]">Journey not found</h2>
        <Link to="/dashboard" className="text-[#0E2238] font-bold text-sm hover:underline">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const handleEnableGPS = () => {
    setLocError(null);
    if (!navigator.geolocation) {
      setLocError('Geolocation is unavailable in this browser. Use Manual Station Mode below.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => updateLocationGPS(pos.coords.latitude, pos.coords.longitude),
      () => setLocError('Location permission declined. Use Manual Station Mode instead.')
    );
  };

  const handleDelete = () => {
    deleteJourney(snapshot.journey.journeyId);
    navigate('/dashboard');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-extrabold text-[#0E2238]">
              {snapshot.journey.title}
            </h1>
            <RiskBadge level={snapshot.journey.overallRiskLevel} />
          </div>
          <p className="text-xs text-[#0E2238]/60 mt-1 font-mono">
            Last evaluated: {formatTimeShort(snapshot.syncedAt)} ({formatRelativeAge(snapshot.syncedAt)})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            disabled={isOffline || liveSyncing}
            onClick={() => {
              const firstTrain = snapshot.journey.legs.find((l) => /^\d{4,5}$/.test(l.trainNumber))
                ?.trainNumber;
              if (firstTrain) void syncLiveTrain(firstTrain, 0, false);
            }}
            className="px-3.5 py-2 rounded-xl bg-[#1B3A5C] hover:bg-[#0E2238] text-[#F8FAFC] text-xs font-bold flex items-center gap-1.5 disabled:opacity-40"
          >
            <Radar className="w-3.5 h-3.5 text-[#F59E0B]" />
            {liveSyncing ? 'Syncing IRCTC...' : 'Sync IRCTC Live'}
          </button>
          <button
            disabled={isOffline}
            onClick={refreshAll}
            className="px-3.5 py-2 rounded-xl bg-[#D97706] hover:bg-[#B45309] border border-[#B45309] text-[#F8FAFC] text-xs font-bold flex items-center gap-1.5 disabled:opacity-40"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Recalculate Risk
          </button>
          <button
            disabled={isOffline}
            onClick={handleDelete}
            className="px-3 py-2 rounded-xl bg-rose-100 border border-rose-300 text-rose-800 text-xs font-semibold flex items-center gap-1 disabled:opacity-40"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete
          </button>
        </div>
      </div>

      {liveError && (
        <div className="p-3 rounded-xl bg-rose-100 border border-rose-300 text-rose-900 text-xs font-semibold">
          {liveError}
        </div>
      )}

      <CorridorMap snapshot={snapshot} location={location} />

      <div className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold uppercase tracking-wider text-[#0E2238] flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-[#0F766E]" /> Passenger Location Awareness (Privacy-First)
          </div>
          <p className="text-xs text-[#0E2238]/70">
            {location.mode === 'GPS' && location.consentGranted
              ? `GPS Active: ${location.distanceToStationMeters ?? '—'}m from ${
                  location.nearestStationCode
                } (~${location.estimatedWalkToStationMinutes ?? '—'} min walk).`
              : location.mode === 'MANUAL'
              ? `Manual Station Mode: Positioned near ${location.nearestStationCode} (~${
                  location.estimatedWalkToStationMinutes ?? 5
                } min walk to platform).`
              : 'GPS is disabled by default. Grant consent for live station approach ETA or use Manual Mode.'}
          </p>
          {locError && <p className="text-xs text-amber-700 font-medium">{locError}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            disabled={isOffline}
            onClick={handleEnableGPS}
            className="px-3 py-2 rounded-xl bg-[#D97706] border border-[#B45309] text-[#F8FAFC] text-xs font-bold hover:bg-[#B45309] disabled:opacity-40"
          >
            Enable GPS With Consent
          </button>
          <select
            value={manualStation}
            onChange={(e) => setManualStation(e.target.value)}
            className="rounded-lg bg-white border border-[#0E2238]/15 px-2.5 py-2 text-xs text-[#0E2238]"
          >
            {stations.map((s) => (
              <option key={s.stationCode} value={s.stationCode}>
                {s.stationCode}
              </option>
            ))}
          </select>
          <button
            disabled={isOffline}
            onClick={() => updateLocationManual(manualStation)}
            className="px-3 py-2 rounded-xl bg-white border border-[#0E2238]/15 text-[#0E2238] text-xs font-semibold hover:bg-[#F8FAFC] disabled:opacity-40"
          >
            Set Manual Station
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {snapshot.journey.legs.map((leg, idx) => {
          const st = snapshot.trainStatuses[leg.trainNumber];
          const assessment = snapshot.riskAssessments.find((a) => a.connectionIndex === idx);
          const destStation = snapshot.stations[leg.destinationStationCode];

          return (
            <React.Fragment key={leg.legId}>
              <div className="glass-panel rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2.5 py-1 rounded-lg bg-[#0D9488] text-[#F8FAFC] border border-[#0D9488]/50 font-mono text-xs font-bold text-[#0E2238]">
                      LEG {idx + 1} • {leg.trainNumber}
                    </span>
                    <span className="font-display font-bold text-[#0E2238]">
                      {leg.trainName}
                    </span>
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
                    <div className="text-[#0E2238]/60">Origin</div>
                    <div className="text-[#0E2238] font-bold mt-0.5">
                      {leg.originStationName} ({leg.originStationCode})
                    </div>
                    <div className="font-mono font-semibold text-[#0F766E] mt-0.5">
                      Dep {formatTimeShort(st?.estimatedDeparture ?? leg.scheduledDeparture)} • Plat{' '}
                      {leg.departurePlatform || 'TBD'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#0E2238]/60">Arrival</div>
                    <div className="text-[#0E2238] font-bold mt-0.5">
                      {leg.destinationStationName} ({leg.destinationStationCode})
                    </div>
                    <div className="font-mono font-semibold text-[#0F766E] mt-0.5">
                      Est Arr {formatTimeShort(st?.estimatedArrival ?? leg.scheduledArrival)} •
                      Plat {leg.arrivalPlatform || 'TBD'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#0E2238]/60">Live Telemetry</div>
                    <div className="text-[#0E2238] font-bold mt-0.5">
                      {st?.runningState ?? 'UNKNOWN'}{' '}
                      {st && st.delayMinutes > 0 ? `(+${st.delayMinutes}m)` : ''}
                    </div>
                    <div className="text-[#0E2238]/55 mt-0.5">
                      Updated {formatRelativeAge(st?.lastUpdatedAt)}
                    </div>
                    {st?.liveMeta?.currentStationName && (
                      <div className="text-[11px] font-mono text-[#0F766E] font-semibold mt-1">
                        IRCTC: {st.liveMeta.currentStationName} ({st.liveMeta.currentStationCode}) •
                        Plat {st.liveMeta.platform || 'TBD'} • {st.liveMeta.dataFrom}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {assessment && (
                <div className="ml-4 sm:ml-8 border-l-2 border-[#0E2238]/30 pl-4 sm:pl-6 py-1">
                  <div className="glass-subtle rounded-2xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-amber-600" />
                        <span className="font-display font-bold text-sm text-[#0E2238]">
                          Interchange at {assessment.interchangeStationName} (
                          {assessment.interchangeStationCode})
                        </span>
                        {assessment.cascadeAffected && (
                          <span className="px-2 py-0.5 rounded bg-rose-100 border border-rose-300 text-rose-800 text-[10px] font-bold">
                            CASCADE IMPACTED
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <ConfidenceBadge level={assessment.confidenceLevel} />
                        <RiskBadge level={assessment.riskLevel} size="sm" />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#0E2238]/10">
                        <div className="text-[#0E2238]/60">Available Time</div>
                        <div className="font-mono font-bold text-[#0E2238] text-sm">
                          {assessment.availableConnectionMinutes} min
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#0E2238]/10">
                        <div className="text-[#0E2238]/60">Platform Transfer</div>
                        <div className="font-mono font-bold text-[#0E2238] text-sm">
                          {assessment.requiredTransferMinutes} min
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#0E2238]/10">
                        <div className="text-[#0E2238]/60">Safety Margin Left</div>
                        <div
                          className={`font-mono font-bold text-sm ${
                            assessment.remainingBufferMinutes >= 0
                              ? 'text-[#0F766E]'
                              : 'text-rose-600'
                          }`}
                        >
                          {assessment.remainingBufferMinutes >= 0
                            ? `+${assessment.remainingBufferMinutes}`
                            : assessment.remainingBufferMinutes}{' '}
                          min
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#0E2238]/10">
                        <div className="text-[#0E2238]/60">Miss Probability</div>
                        <div className="font-mono font-bold text-amber-700 text-sm">
                          {assessment.missProbability}% (±{assessment.uncertaintyMinutes}m)
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-[#0E2238]/80">{assessment.explanation}</p>

                    {destStation && (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#0E2238]/65 pt-1 border-t border-[#0E2238]/10">
                        <span>
                          Accessibility: {destStation.accessibilityNotes} (Crowd:{' '}
                          {destStation.currentCrowdLevel} • {destStation.crowdDataSource})
                        </span>
                        <span className="inline-flex items-center gap-1 text-[#0E2238] font-mono font-semibold">
                          <Phone className="w-3 h-3 text-[#0F766E]" /> Rail Assist:{' '}
                          {destStation.railwayAssistancePhone}
                        </span>
                      </div>
                    )}

                    {assessment.riskLevel !== 'GREEN' && (
                      <div className="flex items-center gap-2 text-xs text-amber-900 bg-amber-50 p-2.5 rounded-xl border border-amber-200">
                        <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" />
                        <span>
                          <Link to="/routes" className="underline font-bold text-[#0E2238]">
                            Inspect Alternative Recovery Routes
                          </Link>{' '}
                          or ask the{' '}
                          <Link to="/assistant" className="underline font-bold text-[#0E2238]">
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
