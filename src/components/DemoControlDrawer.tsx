import React, { useState } from 'react';
import {
  Activity,
  RotateCcw,
  Sliders,
  Users,
  WifiOff,
  X,
  XOctagon,
  Zap
} from 'lucide-react';
import { useFogMode } from '../context/FogModeContext';
import type { CrowdLevel } from '../types/fogMode';

export function DemoControlDrawer() {
  const {
    selectedSnapshot,
    stations,
    demoState,
    demoDrawerOpen,
    setDemoDrawerOpen,
    triggerDemoRisk,
    mutateDemoTrain,
    mutateDemoStation,
    setDemoOutage,
    resetDemo
  } = useFogMode();

  const [selectedTrain, setSelectedTrain] = useState('');
  const [delayMinutes, setDelayMinutes] = useState(22);
  const [staleMinutesAgo, setStaleMinutesAgo] = useState(0);
  const [stationCode, setStationCode] = useState('BRU');
  const [crowdLevel, setCrowdLevel] = useState<CrowdLevel>('HIGH');
  const [transferOverride, setTransferOverride] = useState(14);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!demoDrawerOpen) return null;

  const legs = selectedSnapshot?.journey.legs ?? [];
  const activeTrain = selectedTrain || legs[0]?.trainNumber || 'EST9114';

  const applyWithToast = (label: string, fn: () => void) => {
    fn();
    setFeedback(`Applied: ${label}`);
  };

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-[#F8FAFC]/95 border-l border-[#1B3A5C]/15 backdrop-blur-2xl shadow-2xl flex flex-col text-[#0E2238]">
      <div className="p-5 border-b border-[#1B3A5C]/10 flex items-center justify-between bg-white/75">
        <div>
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#D97706]" />
            <h2 className="font-display font-bold text-base text-[#0E2238]">
              DEMO SIMULATION CONTROL PANEL
            </h2>
          </div>
          <p className="text-xs text-[#1B3A5C]/70 mt-0.5">
            Inject live delays, cancellations &amp; outages—watch Fog Mode react instantly.
          </p>
        </div>
        <button
          onClick={() => setDemoDrawerOpen(false)}
          className="p-2 rounded-lg text-[#1B3A5C]/65 hover:text-[#0E2238] hover:bg-[#E6EDF6]"
          aria-label="Close Demo Controls"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {feedback && (
          <div className="px-3 py-2 rounded-lg bg-[#0D9488]/20 border border-[#0D9488]/50 text-xs text-[#115E59] font-mono font-semibold">
            {feedback}
          </div>
        )}

        <div className="space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#1B3A5C]/65">
            One-Click Judge Scenarios
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() =>
                applyWithToast('YELLOW Risk (+14m)', () =>
                  triggerDemoRisk(selectedSnapshot?.journey.journeyId, 'YELLOW')
                )
              }
              className="px-3 py-2.5 rounded-xl bg-[#D97706]/15 border border-[#D97706]/45 text-[#92400E] text-xs font-bold hover:bg-[#D97706]/25 flex items-center justify-center gap-1.5"
            >
              <Zap className="w-3.5 h-3.5 text-[#D97706]" /> Trigger YELLOW
            </button>
            <button
              onClick={() =>
                applyWithToast('RED Missed Connection (+32m)', () =>
                  triggerDemoRisk(selectedSnapshot?.journey.journeyId, 'RED')
                )
              }
              className="px-3 py-2.5 rounded-xl bg-rose-100 border border-rose-300 text-rose-900 text-xs font-bold hover:bg-rose-200 flex items-center justify-center gap-1.5"
            >
              <XOctagon className="w-3.5 h-3.5" /> Trigger RED Miss
            </button>
          </div>
        </div>

        <div className="bg-white/85 border border-[#1B3A5C]/12 rounded-xl p-4 space-y-3 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0E2238]">
            <Activity className="w-4 h-4 text-[#0D9488]" /> Train Status Mutation
          </div>
          <div>
            <label className="block text-xs text-[#1B3A5C]/75 mb-1">Target Train</label>
            <select
              value={activeTrain}
              onChange={(e) => setSelectedTrain(e.target.value)}
              className="w-full rounded-lg bg-[#EEF2F7] border border-[#1B3A5C]/15 px-3 py-2 text-sm text-[#0E2238]"
            >
              {legs.map((leg) => (
                <option key={leg.legId} value={leg.trainNumber}>
                  {leg.trainNumber} — {leg.trainName} ({leg.originStationCode}→
                  {leg.destinationStationCode})
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#1B3A5C]/75">Simulated Delay</span>
              <span className="font-mono text-[#0E2238] font-bold">+{delayMinutes} min</span>
            </div>
            <input
              type="range"
              min={0}
              max={90}
              step={1}
              value={delayMinutes}
              onChange={(e) => setDelayMinutes(Number(e.target.value))}
              className="w-full accent-[#1B3A5C]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#1B3A5C]/75">Feed Staleness Age</span>
              <span className="font-mono text-[#B45309] font-bold">
                {staleMinutesAgo} min old
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={45}
              step={5}
              value={staleMinutesAgo}
              onChange={(e) => setStaleMinutesAgo(Number(e.target.value))}
              className="w-full accent-[#D97706]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              onClick={() =>
                applyWithToast(`Delay ${activeTrain} +${delayMinutes}m`, () =>
                  mutateDemoTrain({
                    trainNumber: activeTrain,
                    delayMinutes,
                    cancelled: false,
                    staleMinutesAgo
                  })
                )
              }
              className="px-3 py-2 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-[#F8FAFC] text-xs font-bold"
            >
              Apply Delay &amp; Stale
            </button>
            <button
              onClick={() =>
                applyWithToast(`Cancel Train ${activeTrain}`, () =>
                  mutateDemoTrain({
                    trainNumber: activeTrain,
                    delayMinutes: 0,
                    cancelled: true,
                    staleMinutesAgo: 0
                  })
                )
              }
              className="px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
            >
              Cancel Train
            </button>
          </div>
        </div>

        <div className="bg-white/85 border border-[#1B3A5C]/12 rounded-xl p-4 space-y-3 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0E2238]">
            <Users className="w-4 h-4 text-[#1B3A5C]" /> Station Crowd &amp; Transfer Time
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs text-[#1B3A5C]/75 mb-1">Station</label>
              <select
                value={stationCode}
                onChange={(e) => setStationCode(e.target.value)}
                className="w-full rounded-lg bg-[#EEF2F7] border border-[#1B3A5C]/15 px-2.5 py-2 text-xs text-[#0E2238]"
              >
                {stations.map((s) => (
                  <option key={s.stationCode} value={s.stationCode}>
                    {s.stationCode} — {s.city}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#1B3A5C]/75 mb-1">Crowd Level</label>
              <select
                value={crowdLevel}
                onChange={(e) => setCrowdLevel(e.target.value as CrowdLevel)}
                className="w-full rounded-lg bg-[#EEF2F7] border border-[#1B3A5C]/15 px-2.5 py-2 text-xs text-[#0E2238]"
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
              <span className="text-[#1B3A5C]/75">Base Transfer Override</span>
              <span className="font-mono font-bold text-[#0E2238]">{transferOverride} min</span>
            </div>
            <input
              type="range"
              min={3}
              max={35}
              value={transferOverride}
              onChange={(e) => setTransferOverride(Number(e.target.value))}
              className="w-full accent-[#1B3A5C]"
            />
          </div>

          <button
            onClick={() =>
              applyWithToast(`Station ${stationCode} (${crowdLevel}, ${transferOverride}m)`, () =>
                mutateDemoStation({
                  stationCode,
                  crowdLevel,
                  transferOverrideMinutes: transferOverride
                })
              )
            }
            className="w-full px-3 py-2 rounded-lg bg-[#1B3A5C] hover:bg-[#0E2238] text-[#F8FAFC] text-xs font-semibold"
          >
            Update Station Conditions
          </button>
        </div>

        <div className="bg-white/85 border border-[#1B3A5C]/12 rounded-xl p-4 space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#0E2238] flex items-center gap-1.5">
              <WifiOff className="w-4 h-4 text-rose-600" />
              Simulate Train API Outage
            </span>
            <button
              onClick={() =>
                applyWithToast(
                  demoState.globalApiOutage ? 'Restored Train API' : 'Simulated API Outage',
                  () => setDemoOutage(!demoState.globalApiOutage)
                )
              }
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                demoState.globalApiOutage
                  ? 'bg-rose-100 border-rose-300 text-rose-900'
                  : 'bg-[#EEF2F7] border-[#1B3A5C]/15 text-[#0E2238]'
              }`}
            >
              {demoState.globalApiOutage ? 'OUTAGE ACTIVE (Restore)' : 'Trigger Outage'}
            </button>
          </div>

          <button
            onClick={() => applyWithToast('Reset all demo overrides', resetDemo)}
            className="w-full px-3 py-2.5 rounded-xl bg-[#EEF2F7] hover:bg-[#DCE6F2] border border-[#1B3A5C]/15 text-[#0E2238] text-xs font-bold flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4 text-[#1B3A5C]" />
            Reset Demo to Baseline Schedules
          </button>
        </div>
      </div>
    </div>
  );
}
