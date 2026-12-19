import React, { useEffect, useState } from 'react';
import { ConnectionRiskAssessment } from '@fogmode/shared';
import { Clock, ShieldAlert } from 'lucide-react';
import { api } from '../api/client';
import { RailwaySignalLamp } from '../components/RailwaySignalAlert';
import { CountUp } from '../components/ReactBitsMotion';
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
      <div className="glass-panel rounded-2xl p-10 text-center text-[#765B47]">
        Create or select a journey to inspect predictive connection-risk math.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#2E1D13]">
            Predictive Risk Engine Breakdown
          </h1>
          <p className="text-sm text-[#5A3E2B] mt-1">
            Transparent rule-based connection scoring with hysteresis, data freshness, and uncertainty bounds.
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

      {/* Risk Cards per Connection */}
      <div className="space-y-5">
        {selectedSnapshot.riskAssessments.map((r) => {
          const totalNeedRaw = Math.max(1, r.requiredTransferMinutes + r.safetyBufferMinutes);
          const totalNeed = Number(totalNeedRaw.toFixed(1));
          const fillPct = Math.max(0, Math.min(100, Math.round((r.availableConnectionMinutes / totalNeedRaw) * 100)));
          const ringColor =
            r.riskLevel === 'RED'
              ? '#B83B3B'
              : r.riskLevel === 'ORANGE'
                ? '#C86428'
                : r.riskLevel === 'YELLOW'
                  ? '#D5851F'
                  : '#6B8C52';
          const circumference = 2 * Math.PI * 24;
          const dashOffset = circumference * (1 - Math.max(0, Math.min(100, r.missProbability)) / 100);

          return (
            <div key={r.assessmentId} className="glass-panel rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-mono text-[#567540] font-semibold">
                    CONNECTION {r.connectionIndex + 1} • {r.fromTrainNumber} → {r.toTrainNumber}
                  </div>
                  <h2 className="font-display text-xl font-bold text-[#2E1D13] mt-0.5">
                    Interchange at {r.interchangeStationName} ({r.interchangeStationCode})
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <RailwaySignalLamp level={r.riskLevel} />
                  <ConfidenceBadge level={r.confidenceLevel} />
                  <RiskBadge level={r.riskLevel} />
                </div>
              </div>

              {/* Margin Bar & Miss Probability Ring */}
              <div className="grid sm:grid-cols-12 gap-4 items-center p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                <div className="sm:col-span-9 space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-[#5A3E2B]">Available vs Required Transfer + Buffer</span>
                    <span className="font-bold" style={{ color: ringColor }}>
                      {r.availableConnectionMinutes}m / {totalNeed}m ({fillPct}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#EAE2D5] border border-[#DDD3C4] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${fillPct}%`, backgroundColor: ringColor }}
                    />
                  </div>
                </div>
                <div className="sm:col-span-3 flex items-center justify-start sm:justify-end gap-3">
                  <svg viewBox="0 0 60 60" className="w-14 h-14 shrink-0">
                    <circle cx="30" cy="30" r="24" fill="none" stroke="#EAE2D5" strokeWidth="5" />
                    <circle
                      cx="30"
                      cy="30"
                      r="24"
                      fill="none"
                      stroke={ringColor}
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={dashOffset}
                      transform="rotate(-90 30 30)"
                      className="transition-all duration-700"
                    />
                    <text
                      x="30"
                      y="34"
                      textAnchor="middle"
                      fill="#2E1D13"
                      fontSize="12"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="700"
                    >
                      {r.missProbability}%
                    </text>
                  </svg>
                  <div className="text-[11px] text-[#765B47] leading-tight">
                    <div className="text-[#3B2619] font-semibold">Miss Risk</div>
                    <div>±{r.uncertaintyMinutes}m bound</div>
                  </div>
                </div>
              </div>

              {/* Key Metrics Row */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  <div className="text-[11px] text-[#765B47]">Available Window</div>
                  <div className="font-mono text-xl font-bold text-[#2E1D13] mt-1">
                    <CountUp value={r.availableConnectionMinutes} suffix="m" />
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  <div className="text-[11px] text-[#765B47]">Estimated Transfer</div>
                  <div className="font-mono text-xl font-bold text-[#567540] mt-1">
                    <CountUp value={r.requiredTransferMinutes} suffix="m" />
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  <div className="text-[11px] text-[#765B47]">Safety Buffer</div>
                  <div className="font-mono text-xl font-bold text-[#462E1F] mt-1">
                    <CountUp value={r.safetyBufferMinutes} suffix="m" />
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  <div className="text-[11px] text-[#765B47]">Net Spare Margin</div>
                  <div
                    className={`font-mono text-xl font-bold mt-1 ${
                      r.remainingBufferMinutes >= 0 ? 'text-[#465F33]' : 'text-[#8E2626]'
                    }`}
                  >
                    <CountUp
                      value={r.remainingBufferMinutes}
                      prefix={r.remainingBufferMinutes >= 0 ? '+' : ''}
                      suffix="m"
                    />
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  <div className="text-[11px] text-[#765B47]">Miss Probability</div>
                  <div className="font-mono text-xl font-bold text-[#B86E14] mt-1">
                    <CountUp value={r.missProbability} suffix="%" />
                  </div>
                </div>
              </div>

              {/* Factor Waterfall Breakdown */}
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#765B47]">
                  Factor Attribution Breakdown
                </div>
                <div className="space-y-2">
                  {r.factors.map((f, i) => {
                    const maxAbs = Math.max(1, ...r.factors.map((item) => Math.abs(item.minutesImpact)));
                    const barPct = Math.min(100, Math.round((Math.abs(f.minutesImpact) / maxAbs) * 100));
                    return (
                      <div
                        key={`${f.key}_${i}`}
                        className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] text-xs space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <div className="font-semibold text-[#3B2619]">{f.label}</div>
                            <div className="text-[#765B47] mt-0.5">{f.description}</div>
                          </div>
                          <span className="font-mono font-bold text-[#9B5A0E]">
                            {f.minutesImpact > 0 ? `+${f.minutesImpact}` : f.minutesImpact} min
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[#EAE2D5] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#6B8C52] to-[#D5851F] transition-all duration-700"
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Reasoning & Input Freshness */}
              <div className="p-4 rounded-xl bg-[#F4F0E8] border border-[#DDD3C4] text-xs space-y-2">
                <div className="font-semibold text-[#3B2619] flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-[#D5851F]" /> Classification Reasoning
                </div>
                <p className="text-[#5A3E2B] leading-relaxed">{r.explanation}</p>
                <div className="flex flex-wrap gap-4 text-[11px] font-mono text-[#765B47] pt-1">
                  <span>Calculated: {formatClock(r.calculationTimestamp)}</span>
                  <span>Inbound Feed: {formatRelativeAge(r.inputDataTimestamps.fromTrainUpdatedAt)}</span>
                  <span>Outbound Feed: {formatRelativeAge(r.inputDataTimestamps.toTrainUpdatedAt)}</span>
                  <span>Uncertainty Window: ±{r.uncertaintyMinutes}m</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Historical Risk Assessments */}
      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#6B8C52]" />
          <h2 className="font-display font-semibold text-lg text-[#2E1D13]">Risk Assessment Audit History</h2>
        </div>

        {history.length === 0 ? (
          <p className="text-xs text-[#765B47]">No historical transitions recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#DDD3C4] text-[#765B47]">
                  <th className="py-2 pr-4">Time</th>
                  <th className="py-2 pr-4">Connection</th>
                  <th className="py-2 pr-4">Available</th>
                  <th className="py-2 pr-4">Transfer</th>
                  <th className="py-2 pr-4">Margin</th>
                  <th className="py-2 pr-4">Risk</th>
                  <th className="py-2">Confidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DDD0]">
                {history.slice(0, 15).map((h) => (
                  <tr key={h.assessmentId} className="text-[#3B2619]">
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
