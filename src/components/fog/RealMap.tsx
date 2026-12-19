import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, MapPin } from 'lucide-react';
import type * as Leaflet from 'leaflet';

/**
 * Real interactive map (Leaflet + OpenStreetMap tiles, Esri fallback on tile errors).
 * No API key / billing needed — unlike Google Maps JS API. Leaflet is lazy-loaded
 * so it lands in its own chunk and never slows the first paint.
 */

export interface RealMapPoint {
  code: string;
  name: string;
  lat: number;
  lng: number;
  kind: 'origin' | 'interchange' | 'destination' | 'stop' | 'current';
  passed?: boolean;
  sta?: string;
  std?: string;
  eta?: string;
  etd?: string;
  platform?: string;
  delayMinutes?: number;
}

export interface RealMapSegment {
  coords: Array<[number, number]>;
  color: string;
  dashed?: boolean;
  weight?: number;
  opacity?: number;
}

export interface RealMapTrain {
  lat: number;
  lng: number;
  label: string;
  sublabel?: string;
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function googleMapsUrl(lat: number, lng: number, label?: string): string {
  const q = label ? `${label} railway station` : `${lat},${lng}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

function popupHtml(p: RealMapPoint): string {
  const rows: string[] = [];
  if (p.sta || p.eta) rows.push(`<div>Arrival&nbsp; <b>${esc(p.eta || p.sta || '')}</b>${p.sta && p.eta && p.sta !== p.eta ? ` <span style="opacity:.6">(sched ${esc(p.sta)})</span>` : ''}</div>`);
  if (p.std || p.etd) rows.push(`<div>Departure&nbsp; <b>${esc(p.etd || p.std || '')}</b>${p.std && p.etd && p.std !== p.etd ? ` <span style="opacity:.6">(sched ${esc(p.std)})</span>` : ''}</div>`);
  if (p.platform) rows.push(`<div>Platform&nbsp; <b>${esc(p.platform)}</b></div>`);
  if (typeof p.delayMinutes === 'number' && p.delayMinutes > 0)
    rows.push(`<div style="color:#B45309"><b>+${p.delayMinutes} min late</b></div>`);
  return `<div class="fog-map-popup">
    <div class="fog-map-popup-title">${esc(p.code)} · ${esc(p.name)}</div>
    ${rows.join('')}
    <a href="${googleMapsUrl(p.lat, p.lng, p.name)}" target="_blank" rel="noreferrer">Open in Google Maps ↗</a>
  </div>`;
}

export function RealMap({
  points,
  segments,
  trains = [],
  overlay,
  heightClass = 'h-[340px] sm:h-[400px]',
  ariaLabel = 'Real map of the train route'
}: {
  points: RealMapPoint[];
  segments: RealMapSegment[];
  trains?: RealMapTrain[];
  overlay?: React.ReactNode;
  heightClass?: string;
  ariaLabel?: string;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const layerRef = useRef<Leaflet.LayerGroup | null>(null);
  const leafletRef = useRef<typeof Leaflet | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [scrollZoom, setScrollZoom] = useState(false);
  const dataRef = useRef({ points, segments, trains });
  dataRef.current = { points, segments, trains };
  const fitKey = points.map((p) => p.code).join('-') + '|' + segments.length;

  const draw = () => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !map) return;
    if (layerRef.current) layerRef.current.remove();
    const group = L.layerGroup().addTo(map);
    layerRef.current = group;
    const { points: pts, segments: segs, trains: trs } = dataRef.current;

    segs.forEach((seg) => {
      if (seg.coords.length < 2) return;
      L.polyline(seg.coords, {
        color: '#FFFFFF',
        weight: (seg.weight ?? 4) + 4,
        opacity: 0.75,
        lineJoin: 'round',
        lineCap: 'round'
      }).addTo(group);
      L.polyline(seg.coords, {
        color: seg.color,
        weight: seg.weight ?? 4,
        opacity: seg.opacity ?? 0.95,
        dashArray: seg.dashed ? '7 8' : undefined,
        lineJoin: 'round',
        lineCap: 'round'
      }).addTo(group);
    });

    pts.forEach((p) => {
      const major = p.kind !== 'stop';
      const icon = L.divIcon({
        className: 'fog-map-divicon',
        html: `<div class="fog-map-marker fog-map-marker--${p.kind}${p.passed ? ' is-passed' : ''}">${
          major ? `<span class="fog-map-marker-label${p.kind === 'destination' ? ' fog-map-marker-label--below' : ''}">${esc(p.code)}</span>` : ''
        }<span class="fog-map-marker-dot"></span></div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0]
      });
      L.marker([p.lat, p.lng], { icon, keyboard: true, title: `${p.code} ${p.name}` })
        .bindPopup(popupHtml(p), { closeButton: true, maxWidth: 260 })
        .addTo(group);
    });

    trs.forEach((t, ti) => {
      const icon = L.divIcon({
        className: 'fog-map-divicon',
        html: `<div class="fog-map-train"><span class="fog-map-train-pulse"></span><span class="fog-map-train-badge fog-map-train-badge--${ti % 2 === 0 ? 'right' : 'left'}">🚆 ${esc(t.label)}${t.sublabel ? ` · ${esc(t.sublabel)}` : ''}</span></div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0]
      });
      L.marker([t.lat, t.lng], { icon, keyboard: false, title: t.label, zIndexOffset: 1000 })
        .bindPopup(
          `<div class="fog-map-popup"><div class="fog-map-popup-title">🚆 ${esc(t.label)}</div>${
            t.sublabel ? `<div>${esc(t.sublabel)}</div>` : ''
          }<a href="${googleMapsUrl(t.lat, t.lng)}" target="_blank" rel="noreferrer">Open in Google Maps ↗</a></div>`
        )
        .addTo(group);
    });

    const all: Array<[number, number]> = [
      ...pts.map((p) => [p.lat, p.lng] as [number, number]),
      ...segs.flatMap((s) => s.coords)
    ];
    if (all.length === 1) map.setView(all[0], 9);
    else if (all.length > 1)
      map.fitBounds(L.latLngBounds(all), { padding: [36, 36], maxZoom: 10 });
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [L] = await Promise.all([
          import('leaflet'),
          import('leaflet/dist/leaflet.css')
        ]);
        if (cancelled || !hostRef.current || mapRef.current) return;
        leafletRef.current = L;
        const map = L.map(hostRef.current, {
          scrollWheelZoom: false,
          zoomControl: true,
          attributionControl: true,
          tapTolerance: 24
        });
        mapRef.current = map;
        // Key-free tiles: OpenStreetMap standard primary, Esri World Street Map fallback.
        const osmTiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
          maxZoom: 19
        });
        const esriTiles = L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
          {
            attribution:
              'Tiles &copy; Esri — Source: Esri, HERE, Garmin, OpenStreetMap contributors, and the GIS user community',
            maxZoom: 18
          }
        );
        let tiles = osmTiles;
        let tileErrors = 0;
        let fellBack = false;
        const onTileError = () => {
          tileErrors += 1;
          if (tileErrors >= 4 && !fellBack && !cancelled) {
            fellBack = true;
            tileErrors = 0;
            map.removeLayer(osmTiles);
            tiles = esriTiles;
            tiles.on('tileerror', onTileError);
            tiles.on('load', () => { if (!cancelled) setStatus('ready'); });
            tiles.addTo(map);
          } else if (tileErrors >= 8 && !cancelled) setStatus('error');
        };
        tiles.on('tileerror', onTileError);
        tiles.on('load', () => {
          if (!cancelled) setStatus('ready');
        });
        tiles.addTo(map);
        draw();
        setStatus((s) => (s === 'error' ? s : 'ready'));
        window.setTimeout(() => map.invalidateSize(), 250);
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (status === 'ready') draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, JSON.stringify(trains), status]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (scrollZoom) map.scrollWheelZoom.enable();
    else map.scrollWheelZoom.disable();
  }, [scrollZoom, status]);

  if (points.length === 0) {
    return (
      <div className="rounded-xl bg-[#F8FAFC] border border-[#1B3A5C]/10 p-4 text-xs text-[#1B3A5C]/75">
        Map coordinates are not available for this journey yet.
      </div>
    );
  }

  return (
    <div className="fog-realmap relative rounded-xl overflow-hidden border border-[#1B3A5C]/15 shadow-inner shadow-[#1B3A5C]/10">
      <div ref={hostRef} className={`${heightClass} w-full z-0`} role="application" aria-label={ariaLabel} />
      {overlay}
      <button
        type="button"
        onClick={() => setScrollZoom((v) => !v)}
        className={`absolute bottom-8 right-2 z-[500] glass-chip rounded-full px-2.5 py-1 text-[10px] font-bold shadow border micro-press ${
          scrollZoom
            ? 'bg-[#0E2238] text-white border-[#0E2238]'
            : 'bg-white/95 text-[#1B3A5C] border-[#1B3A5C]/25 hover:bg-white'
        }`}
        aria-pressed={scrollZoom}
        title="Toggle mouse-wheel zoom (off by default so the page scrolls normally)"
      >
        Scroll zoom {scrollZoom ? 'on' : 'off'}
      </button>
      {status === 'loading' && (
        <div className="absolute inset-0 z-[600] fog-skeleton grid place-items-center" role="status" aria-busy="true" aria-label="Loading real map">
          <span className="glass-chip rounded-full px-3 py-1.5 text-xs font-bold text-[#1B3A5C]">Loading real map…</span>
        </div>
      )}
      {status === 'error' && (
        <div className="absolute inset-x-0 bottom-0 z-[600] bg-white/97 border-t border-[#D97706]/40 p-3 text-xs text-[#1B3A5C]">
          <div className="font-bold text-[#92400E] flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" /> Map tiles could not load (offline or blocked). Stations:
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {points
              .filter((p) => p.kind !== 'stop')
              .map((p) => (
                <a
                  key={p.code}
                  href={googleMapsUrl(p.lat, p.lng, p.name)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-full bg-[#EEF2F7] border border-[#1B3A5C]/20 px-2 py-0.5 font-mono font-bold hover:bg-white"
                >
                  {p.code} <ExternalLink className="w-3 h-3" />
                </a>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
