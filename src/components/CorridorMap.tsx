import React, { useMemo } from 'react';
import { MapPin, Navigation } from 'lucide-react';
import type { JourneySnapshot, LocationState, RiskLevel } from '../types/fogMode';
import { RealMap, type RealMapPoint, type RealMapSegment, type RealMapTrain } from './fog/RealMap';
import { stationCoords } from './fog/stations';

const RISK_COLORS: Record<RiskLevel, string> = {
  GREEN: '#0F766E',
  YELLOW: '#D97706',
  ORANGE: '#B85A19',
  RED: '#B91C1C'
};

function interpolate(coords: Array<[number, number]>, frac: number): [number, number] {
  if (coords.length === 1) return coords[0];
  const dists: number[] = [0];
  for (let i = 1; i < coords.length; i++) {
    const dLat = coords[i][0] - coords[i - 1][0];
    const dLng = coords[i][1] - coords[i - 1][1];
    dists.push(dists[i - 1] + Math.hypot(dLat, dLng));
  }
  const total = dists[dists.length - 1] || 1;
  const target = Math.max(0, Math.min(1, frac)) * total;
  for (let i = 1; i < coords.length; i++) {
    if (target <= dists[i]) {
      const span = dists[i] - dists[i - 1] || 1;
      const t = (target - dists[i - 1]) / span;
      return [
        coords[i - 1][0] + (coords[i][0] - coords[i - 1][0]) * t,
        coords[i - 1][1] + (coords[i][1] - coords[i - 1][1]) * t
      ];
    }
  }
  return coords[coords.length - 1];
}

export function CorridorMap({
  snapshot,
  location
}: {
  snapshot: JourneySnapshot;
  location?: LocationState;
}) {
  const legs = snapshot.journey.legs;

  const { points, segments, trains, overlayChips } = useMemo(() => {
    const pts: RealMapPoint[] = [];
    const segs: RealMapSegment[] = [];
    const trs: RealMapTrain[] = [];
    const chips: string[] = [];

    const coordOf = (code: string): [number, number] | undefined => {
      const st = snapshot.stations[code];
      if (st && Math.abs(st.lat) > 0.1 && Math.abs(st.lng) > 0.1 && !(st.lat === 25 && st.lng === 78))
        return [st.lat, st.lng];
      return stationCoords(code);
    };

    legs.forEach((leg, legIdx) => {
      const status = snapshot.trainStatuses[leg.trainNumber];
      const assessment = snapshot.riskAssessments.find((a) => a.connectionIndex === legIdx);
      const color = assessment
        ? RISK_COLORS[assessment.riskLevel]
        : status?.runningState === 'CANCELLED'
        ? '#B91C1C'
        : '#0F766E';

      // Route geometry: live stops when available, else origin → destination.
      const liveStops = (status?.liveMeta?.stops || []).filter(
        (s) => typeof s.lat === 'number' && typeof s.lng === 'number'
      );
      let coords: Array<[number, number]> = liveStops.map((s) => [s.lat as number, s.lng as number]);
      if (coords.length < 2) {
        const a = coordOf(leg.originStationCode);
        const b = coordOf(leg.destinationStationCode);
        coords = [a, b].filter(Boolean) as Array<[number, number]>;
      }
      if (coords.length >= 2) {
        segs.push({
          coords,
          color,
          dashed: status?.runningState === 'CANCELLED',
          weight: 4.5
        });
      }

      // Intermediate live stops as small markers.
      liveStops.forEach((s) => {
        if (s.stationCode === leg.originStationCode || s.stationCode === leg.destinationStationCode) return;
        pts.push({
          code: s.stationCode,
          name: s.stationName,
          lat: s.lat as number,
          lng: s.lng as number,
          kind: s.current ? 'current' : 'stop',
          passed: s.passed,
          sta: s.sta,
          std: s.std,
          eta: s.eta,
          etd: s.etd,
          platform: s.platform,
          delayMinutes: s.delayMinutes
        });
      });

      // Train marker: current live stop if known, else progress interpolation.
      if (status?.runningState !== 'CANCELLED' && coords.length >= 2) {
        const currentStop = liveStops.find((s) => s.current);
        const pos: [number, number] = currentStop
          ? [currentStop.lat as number, currentStop.lng as number]
          : interpolate(coords, Math.max(0.05, Math.min(0.95, (status?.progressPercent ?? 45) / 100)));
        trs.push({
          lat: pos[0],
          lng: pos[1],
          label: leg.trainNumber,
          sublabel: status?.delayMinutes ? `+${status.delayMinutes}m` : 'ON TIME'
        });
      }
      chips.push(
        `${leg.trainNumber} ${status?.runningState === 'CANCELLED' ? 'CANCELLED' : status?.delayMinutes ? `+${status.delayMinutes}m` : 'ON TIME'}`
      );
    });

    // Major nodes: origin, interchange(s), destination.
    legs.forEach((leg, idx) => {
      const nodes: Array<{ code: string; name: string; platform?: string; kind: RealMapPoint['kind'] }> = [];
      if (idx === 0)
        nodes.push({ code: leg.originStationCode, name: leg.originStationName, platform: leg.departurePlatform, kind: 'origin' });
      nodes.push({
        code: leg.destinationStationCode,
        name: leg.destinationStationName,
        platform: leg.arrivalPlatform,
        kind: idx === legs.length - 1 ? 'destination' : 'interchange'
      });
      nodes.forEach((n) => {
        const c = coordOf(n.code);
        if (!c) return;
        const assessment =
          n.kind === 'interchange'
            ? snapshot.riskAssessments.find((a) => a.connectionIndex === idx)
            : undefined;
        if (assessment)
          chips.push(
            `${n.code}: ${assessment.availableConnectionMinutes}m conn / ${assessment.requiredTransferMinutes}m walk`
          );
        pts.push({ code: n.code, name: n.name, lat: c[0], lng: c[1], kind: n.kind, platform: n.platform });
      });
    });

    return { points: pts, segments: segs, trains: trs, overlayChips: chips };
  }, [snapshot, legs]);

  return (
    <div className="glass-panel rounded-2xl p-5 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <Navigation className="w-4 h-4 text-[#1B3A5C]" />
          <h3 className="font-display font-bold text-sm tracking-wide text-[#0E2238]">
            LIVE CORRIDOR &amp; INTERCHANGE TELEMETRY MAP
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-[#1B3A5C]/80 font-medium">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#0D9488] border border-[#1B3A5C]/25" /> Safe
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" /> At Risk
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-600" /> Critical / Missed
          </span>
          {location?.consentGranted && location.nearestStationCode && (
            <span className="inline-flex items-center gap-1 text-[#115E59] font-semibold bg-[#0D9488]/20 border border-[#0D9488]/40 px-2.5 py-0.5 rounded-full">
              <MapPin className="w-3.5 h-3.5" />
              You: {location.distanceToStationMeters ?? '—'}m from {location.nearestStationCode}
            </span>
          )}
        </div>
      </div>

      <RealMap
        points={points}
        segments={segments}
        trains={trains}
        ariaLabel="Real map of the live corridor and interchange"
        overlay={
          <div className="absolute top-2 left-12 z-[500] flex flex-wrap gap-1.5 max-w-[75%] pointer-events-none">
            {overlayChips.map((chip) => (
              <span
                key={chip}
                className="pop-in rounded-full bg-[#0E2238]/85 backdrop-blur-md text-[#F8FAFC] border border-[#D97706]/60 px-2.5 py-1 text-[10px] font-mono font-bold shadow"
              >
                {chip}
              </span>
            ))}
          </div>
        }
      />
      <p className="mt-2 text-[11px] text-[#1B3A5C]/65">
        Real map — drag to pan, pinch or use +/− to zoom, tap any station for timings and a Google Maps link.
      </p>
    </div>
  );
}
