import React, { useState } from 'react';
import { CrowdLevel } from '@fogmode/shared';
import {
  Activity,
  AlertOctagon,
  Clock,
  RotateCcw,
  Sliders,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import { api } from '../api/client';
import { useFogMode } from '../context/FogModeContext';

export function DemoControlDrawer() {
  const {
    selectedSnapshot,
    stations,
    demoState,
    demoDrawerOpen,
    setDemoDrawerOpen,
    setJourneysFromMutation,
  } = useFogMode();

  const [busy, setBusy] = useState(false);
  const [selectedTrain, setSelectedTrain] = useState<string>('');
  const [delayMinutes, setDelayMinutes] = useState<number>(22);
  const [staleMinutes, setStaleMinutes] = useState<number>(0);
  const [selectedStation, setSelectedStation] = useState<string>('BRU');
  const [crowdLevel, setCrowdLevel] = useState<CrowdLevel>('HIGH');
  const [transferOverride, setTransferOverride] = useState<number>(14);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  if (!demoDrawerOpen) return null;

  const legs = selectedSnapshot?.journey.legs ?? [];
  const activeTrain = selectedTrain || legs[0]?.trainNumber || 'EST9114';

  const runAction = async (label: string, fn: () => Promise<{ simulationState: any; journeys: any }>) => {
    setBusy(true);
    setStatusFeedback(null);
    try {
      const res = await fn();
      setJourneysFromMutation(res.journeys, res.simulationState);
      setStatusFeedback(`Applied: ${label}`);
    } catch (err) {
      setStatusFeedback(`Error: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-[#FAF7F2]/95 border-l border-[#CFC3B1] backdrop-blur-xl shadow-[-18px_0_48px_-18px_rgba(59,38,25,0.28)] flex flex-col">
      <div className="p-5 border-b border-[#DDD3C4] bg-[#F4F0E8] flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#D5851F]" />
            <h2 className="font-display font-bold text-base text-[#3B2619]">
              DEMO SIMULATION CONTROL PANEL
            </h2>
          </div>
          <p className="text-xs text-[#765B47] mt-0.5">
            Inject live delays, cancellations &amp; outages—watch Fog Mode react instantly.
          </p>
        </div>
        <button
          onClick={() => setDemoDrawerOpen(false)}
          className="p-2 rounded-lg text-[#765B47] hover:text-[#3B2619] hover:bg-[#EAE2D5]"
          aria-label="Close Demo Controls"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {statusFeedback && (
          <div className="px-3 py-2 rounded-lg bg-[#EBF2E4] border border-[#6B8C52]/40 text-xs text-[#465F33] font-mono">
            {statusFeedback}
          </div>
        )}

        {/* Quick Judge Presets */}
        <div className="space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#765B47]">
            One-Click Judge Scenarios
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              disabled={busy}
              onClick={() =>
                runAction('YELLOW Risk (+14m)', () =>
                  api.triggerDemoRisk(selectedSnapshot?.journey.journeyId, 'YELLOW')
                )
              }
              className="px-3 py-2 rounded-xl bg-[#FBF0DD] border border-[#D5851F]/45 text-[#9B5A0E] text-xs font-semibold hover:bg-[#F5E3C2] flex items-center justify-center gap-1.5"
            >
              <Zap className="w-3.5 h-3.5" /> Trigger YELLOW
            </button>
            <button
              disabled={busy}
              onClick={() =>
                runAction('RED Missed Connection (+32m)', () =>
                  api.triggerDemoRisk(selectedSnapshot?.journey.journeyId, 'RED')
                )
              }
              className="px-3 py-2 rounded-xl bg-[#FBEAEA] border border-[#B83B3B]/45 text-[#8E2626] text-xs font-semibold hover:bg-[#F6DADA] flex items-center justify-center gap-1.5"
            >
              <AlertOctagon className="w-3.5 h-3.5" /> Trigger RED Miss
            </button>
          </div>
        </div>

        {/* Train Delay & Cancellation Simulator */}
        <div className="glass-subtle rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#567540]">
            <Activity className="w-4 h-4" /> Train Status Mutation
          </div>

          <div>
            <label className="block text-xs text-[#765B47] mb-1">Target Train</label>
            <select
              value={activeTrain}
              onChange={(e) => setSelectedTrain(e.target.value)}
              className="w-full rounded-lg bg-[#FFFDF9] border border-[#CFC3B1] px-3 py-2 text-sm text-[#3B2619]"
            >
              {legs.map((l) => (
                <option key={l.legId} value={l.trainNumber}>
                  {l.trainNumber} — {l.trainName} ({l.originStationCode}→{l.destinationStationCode})
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#765B47]">Simulated Delay</span>
              <span className="font-mono text-[#B86E14] font-semibold">+{delayMinutes} min</span>
            </div>
            <input
              type="range"
              min={0}
              max={90}
              step={1}
              value={delayMinutes}
              onChange={(e) => setDelayMinutes(Number(e.target.value))}
              className="w-full accent-[#D5851F]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#765B47]">Feed Staleness Age</span>
              <span className="font-mono text-[#9B5A0E] font-semibold">{staleMinutes} min old</span>
            </div>
            <input
              type="range"
              min={0}
              max={45}
              step={5}
              value={staleMinutes}
              onChange={(e) => setStaleMinutes(Number(e.target.value))}
              className="w-full accent-[#6B8C52]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              disabled={busy}
              onClick={() =>
                runAction(`Delay ${activeTrain} +${delayMinutes}m`, () =>
                  api.mutateDemoTrain({
                    trainNumber: activeTrain,
                    delayMinutes,
                    cancelled: false,
                    apiUnavailable: false,
                    staleMinutesAgo: staleMinutes,
                  })
                )
              }
              className="px-3 py-2 rounded-lg warm-button-primary text-xs font-semibold"
            >
              Apply Delay &amp; Stale
            </button>
            <button
              disabled={busy}
              onClick={() =>
                runAction(`Cancel Train ${activeTrain}`, () =>
                  api.mutateDemoTrain({
                    trainNumber: activeTrain,
                    cancelled: true,
                    apiUnavailable: false,
                  })
                )
              }
              className="px-3 py-2 rounded-lg bg-[#B83B3B] hover:bg-[#9E2F2F] text-[#FFFDF9] text-xs font-semibold"
            >
              Cancel Train
            </button>
          </div>
        </div>

        {/* Station Crowd & Platform Transfer Override */}
        <div className="glass-subtle rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#462E1F]">
            <Clock className="w-4 h-4 text-[#D5851F]" /> Station Crowd &amp; Transfer Time
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs text-[#765B47] mb-1">Station</label>
              <select
                value={selectedStation}
                onChange={(e) => setSelectedStation(e.target.value)}
                className="w-full rounded-lg bg-[#FFFDF9] border border-[#CFC3B1] px-2.5 py-2 text-xs text-[#3B2619]"
              >
                {stations.map((s) => (
                  <option key={s.stationCode} value={s.stationCode}>
                    {s.stationCode} — {s.city}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#765B47] mb-1">Crowd Level</label>
              <select
                value={crowdLevel}
                onChange={(e) => setCrowdLevel(e.target.value as CrowdLevel)}
                className="w-full rounded-lg bg-[#FFFDF9] border border-[#CFC3B1] px-2.5 py-2 text-xs text-[#3B2619]"
              >
                <option value="LOW">LOW</option>
                <option value="MODERATE">MODERATE</option>
                <option value="HIGH">HIGH</option>
                <option value="SEVERE">SEVERE</option>
                <option value="UNKNOWN">UNKNOWN</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#765B47]">Base Transfer Override</span>
              <span className="font-mono text-[#567540] font-semibold">{transferOverride} min</span>
            </div>
            <input
              type="range"
              min={3}
              max={35}
              value={transferOverride}
              onChange={(e) => setTransferOverride(Number(e.target.value))}
              className="w-full accent-[#6B8C52]"
            />
          </div>

          <button
            disabled={busy}
            onClick={() =>
              runAction(`Station ${selectedStation} (${crowdLevel}, ${transferOverride}m)`, () =>
                api.mutateDemoStation({
                  stationCode: selectedStation,
                  crowdLevel,
                  transferOverrideMinutes: transferOverride,
                })
              )
            }
            className="w-full px-3 py-2 rounded-lg bg-[#6B8C52] hover:bg-[#567540] text-[#FFFDF9] text-xs font-semibold transition"
          >
            Update Station Conditions
          </button>
        </div>

        {/* Global API Outage & Reset */}
        <div className="glass-subtle rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#3B2619] flex items-center gap-1.5">
              <WifiOff className="w-4 h-4 text-[#B83B3B]" />
              Simulate Train API Outage
            </span>
            <button
              disabled={busy}
              onClick={() =>
                runAction(
                  demoState?.globalApiOutage ? 'Restored Train API' : 'Simulated API Outage',
                  () => api.setDemoOutage(!demoState?.globalApiOutage)
                )
              }
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                demoState?.globalApiOutage
                  ? 'bg-[#FBEAEA] border-[#B83B3B]/45 text-[#8E2626]'
                  : 'bg-[#FFFDF9] border-[#CFC3B1] text-[#5A3E2B] hover:text-[#3B2619]'
              }`}
            >
              {demoState?.globalApiOutage ? 'OUTAGE ACTIVE (Click to Restore)' : 'Trigger Outage'}
            </button>
          </div>

          <button
            disabled={busy}
            onClick={() => runAction('Reset all demo overrides', () => api.resetDemo())}
            className="w-full px-3 py-2.5 rounded-xl bg-[#EAE2D5] hover:bg-[#DFD5C5] border border-[#CFC3B1] text-[#3B2619] text-xs font-semibold flex items-center justify-center gap-2 transition"
          >
            <RotateCcw className="w-4 h-4" /> Reset Demo to Baseline Schedules
          </button>
        </div>
      </div>
    </div>
  );
}
