import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MonitoringSnapshot,
  PassengerLocationContext,
  RiskLevel,
} from '@fogmode/shared';
import { ArrowRight, Radio } from 'lucide-react';
import { usePrefersReducedMotion } from './ReactBitsMotion';

const BLIP_COLOR: Record<RiskLevel, string> = {
  GREEN: '#6B8C52',
  YELLOW: '#D5851F',
  ORANGE: '#C86428',
  RED: '#B83B3B',
};

/**
 * Interactive warm-linen circular railway radar plotted exclusively from real
 * MonitoringSnapshot train positions, delays, risk levels, and optional GPS distance.
 * Hover or click any train blip to inspect its live telemetry readout.
 */
export function TelemetryRadar({
  snapshot,
  location,
}: {
  snapshot?: MonitoringSnapshot;
  location?: PassengerLocationContext | null;
}) {
  const reduced = usePrefersReducedMotion();
  const [selectedLegId, setSelectedLegId] = useState<string | null>(null);

  const legs = snapshot?.journey.legs ?? [];
  const riskAssessments = snapshot?.riskAssessments ?? [];
  const highestRisk: RiskLevel = snapshot?.journey.overallRiskLevel ?? 'GREEN';

  const nodes = legs.map((leg, idx) => {
    const status = snapshot?.trainStatuses[leg.trainNumber];
    const risk = riskAssessments.find((r) => r.connectionIndex === idx);
    const angleDeg = -65 + idx * (300 / Math.max(1, legs.length));
    const rad = (angleDeg * Math.PI) / 180;
    const progress = Math.max(0.2, Math.min(0.86, (status?.progressPercent ?? 45) / 100));
    const radius = 28 + progress * 54;
    const color =
      status?.runningState === 'CANCELLED'
        ? BLIP_COLOR.RED
        : risk
          ? BLIP_COLOR[risk.riskLevel]
          : BLIP_COLOR.GREEN;

    return {
      key: leg.legId,
      trainNumber: leg.trainNumber,
      trainName: leg.trainName,
      origin: leg.originStationCode,
      station: leg.destinationStationCode,
      platform: leg.arrivalPlatform || status?.platform || 'TBD',
      progressPercent: Math.round(status?.progressPercent ?? 0),
      x: 110 + Math.cos(rad) * radius,
      y: 110 + Math.sin(rad) * radius,
      delay: status?.delayMinutes ?? 0,
      cancelled: status?.runningState === 'CANCELLED',
      riskLevel: risk?.riskLevel ?? ('GREEN' as RiskLevel),
      remainingBuffer: risk?.remainingBufferMinutes,
      color,
    };
  });

  const activeNode = nodes.find((n) => n.key === selectedLegId) ?? nodes[0];

  return (
    <div className="glass-panel rounded-2xl p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Radio className="w-4 h-4 text-[#6B8C52]" />
          <h3 className="font-display font-semibold text-sm text-[#3B2619]">
            Interactive Corridor Radar
          </h3>
        </div>
        <span
          className="px-2 py-0.5 rounded-full border text-[10px] font-mono font-semibold"
          style={{
            borderColor: `${BLIP_COLOR[highestRisk]}66`,
            color: BLIP_COLOR[highestRisk],
            backgroundColor: `${BLIP_COLOR[highestRisk]}18`,
          }}
        >
          {highestRisk}
        </span>
      </div>

      {!snapshot ? (
        <p className="text-xs text-[#765B47] py-6 text-center">
          Select a journey to inspect live corridor blips.
        </p>
      ) : (
        <>
          <div className="relative mx-auto w-56 h-56 flex items-center justify-center">
            <svg viewBox="0 0 220 220" className="w-full h-full">
              <defs>
                <radialGradient id="warmRadarBg" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#FFFDF9" />
                  <stop offset="68%" stopColor="#F4F0E8" />
                  <stop offset="100%" stopColor="#EAE2D5" />
                </radialGradient>
                <linearGradient id="warmSweepGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#6B8C52" stopOpacity="0" />
                  <stop offset="100%" stopColor="#6B8C52" stopOpacity="0.28" />
                </linearGradient>
              </defs>

              <circle cx="110" cy="110" r="102" fill="url(#warmRadarBg)" stroke="#CFC3B1" strokeWidth="1.6" />
              <circle cx="110" cy="110" r="76" fill="none" stroke="rgba(90,62,43,0.18)" strokeDasharray="3 4" />
              <circle cx="110" cy="110" r="50" fill="none" stroke="rgba(90,62,43,0.18)" />
              <circle cx="110" cy="110" r="24" fill="none" stroke="rgba(107,140,82,0.3)" />

              {/* Crosshairs */}
              <line x1="8" y1="110" x2="212" y2="110" stroke="rgba(90,62,43,0.12)" />
              <line x1="110" y1="8" x2="110" y2="212" stroke="rgba(90,62,43,0.12)" />

              {/* Compass Ticks */}
              <text x="110" y="20" textAnchor="middle" fill="#9A8270" fontSize="7" fontFamily="JetBrains Mono, monospace">N</text>
              <text x="110" y="205" textAnchor="middle" fill="#9A8270" fontSize="7" fontFamily="JetBrains Mono, monospace">S</text>
              <text x="19" y="113" textAnchor="middle" fill="#9A8270" fontSize="7" fontFamily="JetBrains Mono, monospace">W</text>
              <text x="201" y="113" textAnchor="middle" fill="#9A8270" fontSize="7" fontFamily="JetBrains Mono, monospace">E</text>

              {/* Rotating Sage/Amber Sweep Beam */}
              <g
                className={reduced ? '' : 'animate-radar-sweep'}
                style={{ transformOrigin: '110px 110px' }}
              >
                <path
                  d="M110 110 L110 10 A100 100 0 0 1 196 60 Z"
                  fill="url(#warmSweepGrad)"
                />
                <line
                  x1="110"
                  y1="110"
                  x2="196"
                  y2="60"
                  stroke="#6B8C52"
                  strokeOpacity="0.8"
                  strokeWidth="1.4"
                />
              </g>

              {/* Center Interchange Hub Marker */}
              <circle cx="110" cy="110" r="4" fill="#462E1F" />
              <circle cx="110" cy="110" r="9" fill="none" stroke="#D5851F" strokeOpacity="0.45" />

              {/* Interactive Real Train & Interchange Blips */}
              {nodes.map((node) => {
                const isSelected = activeNode?.key === node.key;
                return (
                  <g
                    key={node.key}
                    transform={`translate(${node.x}, ${node.y})`}
                    onClick={() => setSelectedLegId(node.key)}
                    onMouseEnter={() => setSelectedLegId(node.key)}
                    style={{ cursor: 'pointer' }}
                    role="button"
                    tabIndex={0}
                    aria-label={`Inspect ${node.trainNumber} heading to ${node.station}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedLegId(node.key);
                      }
                    }}
                  >
                    <circle
                      r={isSelected ? 14 : 10}
                      fill={node.color}
                      fillOpacity={isSelected ? 0.28 : 0.16}
                      className={node.riskLevel !== 'GREEN' || isSelected ? 'animate-rail-pulse' : ''}
                    />
                    <circle
                      r={isSelected ? 5.5 : 4.2}
                      fill={node.color}
                      stroke="#FAF7F2"
                      strokeWidth="1.6"
                    />
                    <text
                      y="-10"
                      textAnchor="middle"
                      fill="#3B2619"
                      fontSize="8.5"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="700"
                    >
                      {node.trainNumber}
                    </text>
                    <text
                      y="16"
                      textAnchor="middle"
                      fill="#765B47"
                      fontSize="7.5"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {node.station}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Interactive Selected Blip Detail Card */}
          {activeNode && (
            <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#DDD3C4] space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-[#3B2619]">
                  {activeNode.trainNumber} • {activeNode.origin}→{activeNode.station}
                </span>
                <span className="font-mono font-semibold" style={{ color: activeNode.color }}>
                  {activeNode.cancelled
                    ? 'CANCELLED'
                    : activeNode.delay > 0
                      ? `+${activeNode.delay}m`
                      : 'ON TIME'}
                </span>
              </div>
              <div className="text-[11px] text-[#765B47] truncate">{activeNode.trainName}</div>
              <div className="flex items-center justify-between text-[10px] font-mono text-[#5A3E2B] pt-0.5">
                <span>Progress: {activeNode.progressPercent}% • Plat {activeNode.platform}</span>
                {activeNode.remainingBuffer !== undefined && (
                  <span>Margin: {activeNode.remainingBuffer >= 0 ? `+${activeNode.remainingBuffer}` : activeNode.remainingBuffer}m</span>
                )}
              </div>
              <Link
                to={`/journeys/${snapshot.journey.journeyId}`}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#567540] hover:underline pt-0.5"
              >
                Open Live Monitor <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          )}

          {/* Compact Selectable List */}
          <div className="space-y-1.5 text-[11px] font-mono">
            {nodes.map((n) => (
              <button
                key={n.key}
                type="button"
                onClick={() => setSelectedLegId(n.key)}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border transition ${
                  activeNode?.key === n.key
                    ? 'bg-[#FBF0DD] border-[#D5851F]/50 text-[#3B2619]'
                    : 'bg-[#FAF7F2]/80 border-[#E5DDD0] text-[#5A3E2B] hover:border-[#CFC3B1]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: n.color }} />
                  {n.trainNumber} → {n.station}
                </span>
                <span style={{ color: n.color }}>
                  {n.cancelled ? 'CANCELLED' : n.delay > 0 ? `+${n.delay}m` : 'ON TIME'}
                </span>
              </button>
            ))}
            {location?.consentGranted && location.nearestStationCode && (
              <div className="text-[10px] text-[#567540] pt-1 text-center font-semibold">
                GPS: {location.distanceToStationMeters ?? '—'}m from {location.nearestStationCode}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
