import React, { useEffect, useState } from 'react';
import { ConnectionRiskAssessment } from '@fogmode/shared';
import { Activity, Clock, ShieldAlert } from 'lucide-react';
import { api } from '../api/client';
import { ConfidenceBadge, RiskBadge, formatClock, formatRelativeAge } from '../components/RiskBadge';
import { useFogMode } from '../context/FogModeContext';

export function RiskAnalysisPage() {
  const { selectedSnapshot, journeys, setSelectedJourneyId, isOffline } = useFogMode();
  const [history, setHistory] = useState<ConnectionRiskAssessment[]>([]);

  useEffect(() => {
    if (!selectedSnapshot || isOffline) return;
    api
      .getRiskHistory(selectedSnapshot.journey.journeyId)
      .then((res) => setHistory(res.history))
      .catch(() => {});
  }, [selectedSnapshot, isOffline]);

  if (!selectedSnapshot) {
    return (
      <div className="glass-panel rounded-2xl p-10 text-center text-slate-400">
        Create or select a journey to inspect predictive connection-risk math.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Predictive Risk Engine Breakdown
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Transparent rule-based connection scoring with hysteresis, data freshness, and uncertainty bounds.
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

      {/* Risk Cards per Connection */}
      <div className="space-y-5">
        {selectedSnapshot.riskAssessments.map((r) => (
          <div key={r.assessmentId} className="glass-panel rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-mono text-cyan-300">
                  CONNECTION {r.connectionIndex + 1} • {r.fromTrainNumber} → {r.toTrainNumber}
                </div>
                <h2 className="font-display text-xl font-bold text-white mt-0.5">
                  Interchange at {r.interchangeStationName} ({r.interchangeStationCode})
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <ConfidenceBadge level={r.confidenceLevel} />
                <RiskBadge level={r.riskLevel} />
              </div>
            </div>

            {/* Key Metrics Row */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <div className="p-3.5 rounded-xl bg-navy-950/80 border border-slate-800">
                <div className="text-[11px] text-slate-400">Available Window</div>
                <div className="font-mono text-xl font-bold text-white mt-1">
                  {r.availableConnectionMinutes}m
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-navy-950/80 border border-slate-800">
                <div className="text-[11px] text-slate-400">Estimated Transfer</div>
                <div className="font-mono text-xl font-bold text-cyan-300 mt-1">
                  {r.requiredTransferMinutes}m
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-navy-950/80 border border-slate-800">
                <div className="text-[11px] text-slate-400">Safety Buffer</div>
                <div className="font-mono text-xl font-bold text-blue-300 mt-1">
                  {r.safetyBufferMinutes}m
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-navy-950/80 border border-slate-800">
                <div className="text-[11px] text-slate-400">Net Spare Margin</div>
                <div
                  className={`font-mono text-xl font-bold mt-1 ${
                    r.remainingBufferMinutes >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {r.remainingBufferMinutes >= 0
                    ? `+${r.remainingBufferMinutes}m`
                    : `${r.remainingBufferMinutes}m`}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-navy-950/80 border border-slate-800">
                <div className="text-[11px] text-slate-400">Miss Probability</div>
                <div className="font-mono text-xl font-bold text-amber-300 mt-1">
                  {r.missProbability}%
                </div>
              </div>
            </div>

            {/* Factor Waterfall Breakdown */}
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Factor Attribution Breakdown
              </div>
              <div className="space-y-2">
                {r.factors.map((f, i) => (
                  <div
                    key={`${f.key}_${i}`}
                    className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-navy-950/60 border border-slate-800/80 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-slate-200">{f.label}</div>
                      <div className="text-slate-400 mt-0.5">{f.description}</div>
                    </div>
                    <span className="font-mono font-bold text-cyan-300">
                      {f.minutesImpact > 0 ? `+${f.minutesImpact}` : f.minutesImpact} min
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Reasoning & Input Freshness */}
            <div className="p-4 rounded-xl bg-slate-900/75 border border-slate-800 text-xs space-y-2">
              <div className="font-semibold text-white flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-cyan-400" /> Classification Reasoning
              </div>
              <p className="text-slate-300 leading-relaxed">{r.explanation}</p>
              <div className="flex flex-wrap gap-4 text-[11px] font-mono text-slate-400 pt-1">
                <span>Calculated: {formatClock(r.calculationTimestamp)}</span>
                <span>Inbound Feed: {formatRelativeAge(r.inputDataTimestamps.fromTrainUpdatedAt)}</span>
                <span>Outbound Feed: {formatRelativeAge(r.inputDataTimestamps.toTrainUpdatedAt)}</span>
                <span>Uncertainty Window: ±{r.uncertaintyMinutes}m</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Historical Risk Assessments */}
      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-blue-400" />
          <h2 className="font-display font-semibold text-lg text-white">Risk Assessment Audit History</h2>
        </div>

        {history.length === 0 ? (
          <p className="text-xs text-slate-400">No historical transitions recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-4">Time</th>
                  <th className="py-2 pr-4">Connection</th>
                  <th className="py-2 pr-4">Available</th>
                  <th className="py-2 pr-4">Transfer</th>
                  <th className="py-2 pr-4">Margin</th>
                  <th className="py-2 pr-4">Risk</th>
                  <th className="py-2">Confidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {history.slice(0, 15).map((h) => (
                  <tr key={h.assessmentId} className="text-slate-300">
                    <td className="py-2.5 pr-4 font-mono">{formatClock(h.calculationTimestamp)}</td>
                    <td className="py-2.5 pr-4 font-mono">
                      {h.fromTrainNumber}→{h.toTrainNumber} ({h.interchangeStationCode})
                    </td>
                    <td className="py-2.5 pr-4 font-mono">{h.availableConnectionMinutes}m</td>
                    <td className="py-2.5 pr-4 font-mono">{h.requiredTransferMinutes}m</td>
                    <td className="py-2.5 pr-4 font-mono">{h.remainingBufferMinutes}m</td>
                    <td className="py-2.5 pr-4">
                      <RiskBadge level={h.riskLevel} size="sm" />
                    </td>
                    <td className="py-2.5 font-mono">{h.confidenceLevel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
