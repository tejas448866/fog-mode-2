import React from 'react';
import { Clock, ShieldAlert } from 'lucide-react';
import { useFogMode } from '../context/FogModeContext';
import {
  ConfidenceBadge,
  RiskBadge,
  formatRelativeAge,
  formatTimeShort
} from '../components/RiskBadges';
import Radar from '../components/react-bits/Radar';

export function RiskAnalysisPage() {
  const { selectedSnapshot, journeys, setSelectedJourneyId } = useFogMode();

  if (!selectedSnapshot) {
    return (
      <div className="glass-panel rounded-2xl p-10 text-center text-[#0E2238]/65">
        Create or select a journey to inspect predictive connection-risk math.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl overflow-hidden border border-[#1B3A5C]/15 shrink-0 shadow-sm">
            <Radar
              color="#0D9488"
              backgroundColor="#F8FAFC"
              mode="sweep"
              speed={0.85}
              targets={4}
              gridOpacity={0.35}
            />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0E2238]">
              Predictive Risk Engine Breakdown
            </h1>
            <p className="text-sm text-[#0E2238]/65 mt-1">
              Transparent rule-based connection scoring with hysteresis, data freshness, and
              uncertainty bounds.
            </p>
          </div>
        </div>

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

      <div className="space-y-5">
        {selectedSnapshot.riskAssessments.map((a) => (
          <div key={a.assessmentId} className="glass-panel rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-mono font-bold text-[#0F766E]">
                  CONNECTION {a.connectionIndex + 1} • {a.fromTrainNumber} → {a.toTrainNumber}
                </div>
                <h2 className="font-display text-xl font-bold text-[#0E2238] mt-0.5">
                  Interchange at {a.interchangeStationName} ({a.interchangeStationCode})
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <ConfidenceBadge level={a.confidenceLevel} />
                <RiskBadge level={a.riskLevel} />
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#0E2238]/10">
                <div className="text-[11px] text-[#0E2238]/60">Available Window</div>
                <div className="font-mono text-xl font-bold text-[#0E2238] mt-1">
                  {a.availableConnectionMinutes}m
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#0E2238]/10">
                <div className="text-[11px] text-[#0E2238]/60">Estimated Transfer</div>
                <div className="font-mono text-xl font-bold text-[#0E2238] mt-1">
                  {a.requiredTransferMinutes}m
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#0E2238]/10">
                <div className="text-[11px] text-[#0E2238]/60">Safety Buffer</div>
                <div className="font-mono text-xl font-bold text-[#0E2238] mt-1">
                  {a.safetyBufferMinutes}m
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#0E2238]/10">
                <div className="text-[11px] text-[#0E2238]/60">Net Spare Margin</div>
                <div
                  className={`font-mono text-xl font-bold mt-1 ${
                    a.remainingBufferMinutes >= 0 ? 'text-[#0F766E]' : 'text-rose-600'
                  }`}
                >
                  {a.remainingBufferMinutes >= 0
                    ? `+${a.remainingBufferMinutes}m`
                    : `${a.remainingBufferMinutes}m`}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#0E2238]/10">
                <div className="text-[11px] text-[#0E2238]/60">Miss Probability</div>
                <div className="font-mono text-xl font-bold text-amber-700 mt-1">
                  {a.missProbability}%
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#0E2238]/60">
                Factor Attribution Breakdown
              </div>
              <div className="space-y-2">
                {a.factors.map((f, idx) => (
                  <div
                    key={`${f.key}_${idx}`}
                    className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-white/80 border border-[#0E2238]/10 text-xs"
                  >
                    <div>
                      <div className="font-bold text-[#0E2238]">{f.label}</div>
                      <div className="text-[#0E2238]/65 mt-0.5">{f.description}</div>
                    </div>
                    <span className="font-mono font-bold bg-[#0D9488]/20 text-[#0E2238] px-2 py-0.5 rounded">
                      {f.minutesImpact > 0 ? `+${f.minutesImpact}` : f.minutesImpact} min
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#0E2238]/10 text-xs space-y-2">
              <div className="font-bold text-[#0E2238] flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-[#0F766E]" /> Classification Reasoning
              </div>
              <p className="text-[#0E2238]/80 leading-relaxed">{a.explanation}</p>
              <div className="flex flex-wrap gap-4 text-[11px] font-mono text-[#0E2238]/55 pt-1">
                <span>Calculated: {formatTimeShort(a.calculationTimestamp)}</span>
                <span>Inbound Feed: {formatRelativeAge(a.inputDataTimestamps.fromTrainUpdatedAt)}</span>
                <span>Outbound Feed: {formatRelativeAge(a.inputDataTimestamps.toTrainUpdatedAt)}</span>
                <span>Uncertainty Window: ±{a.uncertaintyMinutes}m</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#0F766E]" />
          <h2 className="font-display font-bold text-lg text-[#0E2238]">
            Risk Assessment Audit Snapshot
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#0E2238]/15 text-[#0E2238]/60">
                <th className="py-2 pr-4">Time</th>
                <th className="py-2 pr-4">Connection</th>
                <th className="py-2 pr-4">Available</th>
                <th className="py-2 pr-4">Transfer</th>
                <th className="py-2 pr-4">Margin</th>
                <th className="py-2 pr-4">Risk</th>
                <th className="py-2">Confidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0E2238]/10">
              {selectedSnapshot.riskAssessments.map((a) => (
                <tr key={a.assessmentId} className="text-[#0E2238]">
                  <td className="py-2.5 pr-4 font-mono">
                    {formatTimeShort(a.calculationTimestamp)}
                  </td>
                  <td className="py-2.5 pr-4 font-mono">
                    {a.fromTrainNumber}→{a.toTrainNumber} ({a.interchangeStationCode})
                  </td>
                  <td className="py-2.5 pr-4 font-mono">{a.availableConnectionMinutes}m</td>
                  <td className="py-2.5 pr-4 font-mono">{a.requiredTransferMinutes}m</td>
                  <td className="py-2.5 pr-4 font-mono">{a.remainingBufferMinutes}m</td>
                  <td className="py-2.5 pr-4">
                    <RiskBadge level={a.riskLevel} size="sm" />
                  </td>
                  <td className="py-2.5 font-mono">{a.confidenceLevel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
