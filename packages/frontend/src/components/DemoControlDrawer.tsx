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
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-[#080F1E]/95 border-l border-cyan-500/25 backdrop-blur-xl shadow-2xl flex flex-col">
      <div className="p-5 border-b border-slate-800 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-400" />
            <h2 className="font-display font-bold text-base text-white">
              DEMO SIMULATION CONTROL PANEL
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Inject live delays, cancellations & outages—watch Fog Mode react instantly.
          </p>
        </div>
        <button
          onClick={() => setDemoDrawerOpen(false)}
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          aria-label="Close Demo Controls"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {statusFeedback && (
          <div className="px-3 py-2 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-xs text-cyan-200 font-mono">
            {statusFeedback}
          </div>
        )}

        {/* Quick Judge Presets */}
        <div className="space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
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
              className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-200 text-xs font-semibold hover:bg-amber-500/25 flex items-center justify-center gap-1.5"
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
              className="px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-200 text-xs font-semibold hover:bg-rose-500/25 flex items-center justify-center gap-1.5"
            >
              <AlertOctagon className="w-3.5 h-3.5" /> Trigger RED Miss
            </button>
          </div>
        </div>

        {/* Train Delay & Cancellation Simulator */}
        <div className="glass-subtle rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
            <Activity className="w-4 h-4" /> Train Status Mutation
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Target Train</label>
            <select
              value={activeTrain}
              onChange={(e) => setSelectedTrain(e.target.value)}
              className="w-full rounded-lg bg-navy-950 border border-slate-700 px-3 py-2 text-sm text-slate-100"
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
              <span className="text-slate-400">Simulated Delay</span>
              <span className="font-mono text-cyan-300 font-semibold">+{delayMinutes} min</span>
            </div>
            <input
              type="range"
              min={0}
              max={90}
              step={1}
              value={delayMinutes}
              onChange={(e) => setDelayMinutes(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-400">Feed Staleness Age</span>
              <span className="font-mono text-amber-300 font-semibold">{staleMinutes} min old</span>
            </div>
            <input
              type="range"
              min={0}
              max={45}
              step={5}
              value={staleMinutes}
              onChange={(e) => setStaleMinutes(Number(e.target.value))}
              className="w-full accent-amber-400"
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
              className="px-3 py-2 rounded-lg bg-electric-600 hover:bg-electric-500 text-white text-xs font-semibold"
            >
              Apply Delay & Stale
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
              className="px-3 py-2 rounded-lg bg-rose-600/80 hover:bg-rose-600 text-white text-xs font-semibold"
            >
              Cancel Train
            </button>
          </div>
        </div>

        {/* Station Crowd & Platform Transfer Override */}
        <div className="glass-subtle rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-300">
            <Clock className="w-4 h-4" /> Station Crowd & Transfer Time
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Station</label>
              <select
                value={selectedStation}
                onChange={(e) => setSelectedStation(e.target.value)}
                className="w-full rounded-lg bg-navy-950 border border-slate-700 px-2.5 py-2 text-xs text-slate-100"
              >
                {stations.map((s) => (
                  <option key={s.stationCode} value={s.stationCode}>
                    {s.stationCode} — {s.city}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Crowd Level</label>
              <select
                value={crowdLevel}
                onChange={(e) => setCrowdLevel(e.target.value as CrowdLevel)}
                className="w-full rounded-lg bg-navy-950 border border-slate-700 px-2.5 py-2 text-xs text-slate-100"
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
              <span className="text-slate-400">Base Transfer Override</span>
              <span className="font-mono text-blue-300">{transferOverride} min</span>
            </div>
            <input
              type="range"
              min={3}
              max={35}
              value={transferOverride}
              onChange={(e) => setTransferOverride(Number(e.target.value))}
              className="w-full accent-blue-400"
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
            className="w-full px-3 py-2 rounded-lg bg-blue-600/80 hover:bg-blue-600 text-white text-xs font-semibold"
          >
            Update Station Conditions
          </button>
        </div>

        {/* Global API Outage & Reset */}
        <div className="glass-subtle rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <WifiOff className="w-4 h-4 text-rose-400" />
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
                  ? 'bg-rose-500/20 border-rose-500/50 text-rose-200'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              {demoState?.globalApiOutage ? 'OUTAGE ACTIVE (Click to Restore)' : 'Trigger Outage'}
            </button>
          </div>

          <button
            disabled={busy}
            onClick={() => runAction('Reset all demo overrides', () => api.resetDemo())}
            className="w-full px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" /> Reset Demo to Baseline Schedules
          </button>
        </div>
      </div>
    </div>
  );
}
