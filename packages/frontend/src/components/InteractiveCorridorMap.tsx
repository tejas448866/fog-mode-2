import React from 'react';
import {
  MonitoringSnapshot,
  PassengerLocationContext,
  RiskLevel,
} from '@fogmode/shared';
import { MapPin, Navigation } from 'lucide-react';

const RISK_STROKE: Record<RiskLevel, string> = {
  GREEN: '#6B8C52',
  YELLOW: '#D5851F',
  ORANGE: '#C86428',
  RED: '#B83B3B',
};

export function InteractiveCorridorMap({
  snapshot,
  location,
}: {
  snapshot: MonitoringSnapshot;
  location?: PassengerLocationContext | null;
}) {
  const legs = snapshot.journey.legs;
  const nodeCodes: Array<{ code: string; name: string; platform?: string }> = [];
  legs.forEach((leg, i) => {
    if (i === 0) {
      nodeCodes.push({
        code: leg.originStationCode,
        name: leg.originStationName,
        platform: leg.departurePlatform,
      });
    }
    nodeCodes.push({
      code: leg.destinationStationCode,
      name: leg.destinationStationName,
      platform: leg.arrivalPlatform,
    });
  });

  const width = 820;
  const height = 240;
  const padX = 76;
  const stepX = nodeCodes.length > 1 ? (width - padX * 2) / (nodeCodes.length - 1) : 0;

  return (
    <div className="glass-panel rounded-2xl p-5 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <Navigation className="w-4 h-4 text-[#6B8C52]" />
          <h3 className="font-display font-semibold text-sm tracking-wide text-[#3B2619]">
            LIVE CORRIDOR &amp; INTERCHANGE TELEMETRY MAP
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-[#5A3E2B]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#6B8C52]" /> Safe
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D5851F]" /> At Risk
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#B83B3B]" /> Critical / Missed
          </span>
          {location?.consentGranted && location.nearestStationCode && (
            <span className="inline-flex items-center gap-1 text-[#567540] font-semibold">
              <MapPin className="w-3.5 h-3.5" />
              You: {location.distanceToStationMeters ?? '—'}m from {location.nearestStationCode}
            </span>
          )}
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[600px] h-52">
          <defs>
            <pattern id="warmGridDots" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1" fill="rgba(90,62,43,0.14)" />
            </pattern>
          </defs>

          <rect width={width} height={height} rx="14" fill="#F4F0E8" stroke="#E5DDD0" />
          <rect width={width} height={height} rx="14" fill="url(#warmGridDots)" />

          {/* Connecting Track Legs */}
          {legs.map((leg, i) => {
            const x1 = padX + i * stepX;
            const x2 = padX + (i + 1) * stepX;
            const y = 115 + (i % 2 === 0 ? -12 : 12);
            const yNext = 115 + ((i + 1) % 2 === 0 ? -12 : 12);
            const midX = (x1 + x2) / 2;
            const st = snapshot.trainStatuses[leg.trainNumber];
            const risk = snapshot.riskAssessments.find((r) => r.connectionIndex === i);
            const strokeColor = risk
              ? RISK_STROKE[risk.riskLevel]
              : st?.runningState === 'CANCELLED'
                ? '#B83B3B'
                : '#6B8C52';

            const progress = Math.max(0.08, Math.min(0.92, (st?.progressPercent ?? 40) / 100));
            const trainX = x1 + (x2 - x1) * progress;
            const trainY = (y + yNext) / 2 - 14;

            return (
              <g key={leg.legId}>
                {/* Soft track glow */}
                <path
                  d={`M ${x1} ${y} Q ${midX} ${(y + yNext) / 2 - 34} ${x2} ${yNext}`}
                  fill="none"
                  stroke={strokeColor}
                  strokeOpacity="0.2"
                  strokeWidth="10"
                />
                {/* Main trajectory arc */}
                <path
                  d={`M ${x1} ${y} Q ${midX} ${(y + yNext) / 2 - 34} ${x2} ${yNext}`}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="3.2"
                  strokeDasharray={st?.runningState === 'CANCELLED' ? '6 6' : undefined}
                />
                {/* Subtle animated telemetry flow */}
                {st?.runningState !== 'CANCELLED' && (
                  <path
                    d={`M ${x1} ${y} Q ${midX} ${(y + yNext) / 2 - 34} ${x2} ${yNext}`}
                    fill="none"
                    stroke="#FFFDF9"
                    strokeOpacity="0.85"
                    strokeWidth="1.6"
                    strokeDasharray="6 26"
                    className="animate-dash-flow"
                  />
                )}

                {/* Train label pill */}
                <g transform={`translate(${midX}, ${(y + yNext) / 2 - 42})`}>
                  <rect
                    x="-54"
                    y="-14"
                    width="108"
                    height="24"
                    rx="12"
                    fill="#3B2619"
                    stroke={strokeColor}
                    strokeWidth="1.2"
                  />
                  <text
                    textAnchor="middle"
                    y="2"
                    fill="#FAF7F2"
                    fontSize="10.5"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="600"
                  >
                    {leg.trainNumber} {st?.delayMinutes ? `+${st.delayMinutes}m` : 'ON TIME'}
                  </text>
                </g>

                {/* Live train marker */}
                {st?.runningState !== 'CANCELLED' && (
                  <g transform={`translate(${trainX}, ${trainY})`}>
                    <circle r="10" fill={strokeColor} fillOpacity="0.28" className="animate-rail-pulse" />
                    <circle r="4.5" fill="#D5851F" stroke="#FAF7F2" strokeWidth="1.5" />
                  </g>
                )}
              </g>
            );
          })}

          {/* Station Nodes */}
          {nodeCodes.map((node, idx) => {
            const x = padX + idx * stepX;
            const y = 115 + (idx % 2 === 0 ? -12 : 12);
            const isInterchange = idx > 0 && idx < nodeCodes.length - 1;
            const assocRisk = isInterchange
              ? snapshot.riskAssessments.find((r) => r.connectionIndex === idx - 1)
              : undefined;
            const ringColor = assocRisk ? RISK_STROKE[assocRisk.riskLevel] : '#462E1F';

            return (
              <g key={`${node.code}_${idx}`} transform={`translate(${x}, ${y})`}>
                {isInterchange && assocRisk && assocRisk.riskLevel !== 'GREEN' && (
                  <circle
                    r="23"
                    fill="none"
                    stroke={ringColor}
                    strokeOpacity="0.5"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                    className="animate-rail-pulse"
                  />
                )}
                <circle r={isInterchange ? 15 : 12} fill="#FFFDF9" stroke={ringColor} strokeWidth="2.8" />
                <circle r="4.5" fill={ringColor} />
                <text
                  y="32"
                  textAnchor="middle"
                  fill="#3B2619"
                  fontSize="13"
                  fontWeight="700"
                  fontFamily="Space Grotesk, sans-serif"
                >
                  {node.code}
                </text>
                <text y="48" textAnchor="middle" fill="#765B47" fontSize="10">
                  {node.name.length > 20 ? `${node.name.slice(0, 18)}…` : node.name}
                </text>
                {isInterchange && assocRisk && (
                  <text
                    y="-24"
                    textAnchor="middle"
                    fill={ringColor}
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="700"
                  >
                    {assocRisk.availableConnectionMinutes}m conn / {assocRisk.requiredTransferMinutes}m walk
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
