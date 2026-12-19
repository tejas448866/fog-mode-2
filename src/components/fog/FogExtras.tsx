import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Copy,
  LifeBuoy,
  MessageCircle,
  Phone,
  Radar,
  Route,
  Share2,
  TrainFront,
  Volume2,
  VolumeX
} from 'lucide-react';
import type { CustomInterchangeResult } from '../../context/FogModeContext';
import type { LiveStopInfo } from '../../types/fogMode';
import { resolveStationCode, searchStations, stationName } from './stations';
import { panelStrings, SPEECH_LANG, stringsFor, tr, tf, type FogLang } from './i18n';
import { pushConfigured, subscribeToPush, unsubscribeFromPush } from './supabase';
import { SmartPanel } from './FogSmart';
const CarePanel = React.lazy(() => import('./FogCare').then((m) => ({ default: m.CarePanel })));
import { RealMap, type RealMapPoint, type RealMapSegment } from './RealMap';
import { PnrSkeleton, RoutesSkeleton } from './Skeleton';

/* ---------------- Station autocomplete ---------------- */

export function StationAutocomplete({
  value,
  onChange,
  placeholder,
  required
}: {
  value: string;
  onChange: (code: string) => void;
  placeholder?: string;
  required?: boolean;
}) {
  const [text, setText] = useState(value);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const blurTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    setText(value);
  }, [value]);

  const options = useMemo(() => searchStations(text, 8), [text]);
  const resolvedName = stationName(resolveStationCode(text));

  const pick = (code: string) => {
    setText(code);
    onChange(code);
    setOpen(false);
  };

  return (
    <div className="relative">
      <input
        type="text"
        required={required}
        value={text}
        placeholder={placeholder}
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onBlur={() => {
          blurTimer.current = window.setTimeout(() => {
            setOpen(false);
            const code = resolveStationCode(text);
            setText(code);
            onChange(code);
          }, 150);
        }}
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
          setHighlight(0);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setHighlight((h) => Math.min(h + 1, options.length - 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setHighlight((h) => Math.max(h - 1, 0));
          } else if (e.key === 'Enter' && open && options[highlight]) {
            e.preventDefault();
            pick(options[highlight].code);
          } else if (e.key === 'Escape') {
            setOpen(false);
          }
        }}
        className="w-full rounded-lg bg-white border border-[#1B3A5C]/20 px-3 py-2 text-sm font-mono font-bold text-[#0E2238]"
        aria-label={placeholder}
      />
      {resolvedName && text.trim().toUpperCase() !== resolvedName.toUpperCase() && (
        <div className="text-[11px] text-[#1B3A5C]/65 mt-1">
          {resolveStationCode(text)} — {resolvedName}
        </div>
      )}
      {open && options.length > 0 && (
        <ul className="absolute z-30 mt-1 w-full max-h-56 overflow-auto rounded-xl bg-white border border-[#1B3A5C]/20 shadow-lg shadow-[#1B3A5C]/10 py-1">
          {options.map((o, i) => (
            <li key={o.code}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(o.code)}
                className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between gap-2 ${
                  i === highlight ? 'bg-[#EEF2F7]' : 'bg-white'
                } hover:bg-[#EEF2F7]`}
              >
                <span className="text-[#0E2238] font-medium">{o.name}</span>
                <span className="font-mono font-bold text-[#1B3A5C]">{o.code}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------------- Helpers ---------------- */

function fmtCountdown(ms: number): string {
  const abs = Math.abs(ms);
  const totalSec = Math.floor(abs / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const core = h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m ${String(s).padStart(2, '0')}s`;
  return ms < 0 ? `${core} ago` : core;
}

function verdictOf(result: CustomInterchangeResult): 'safe' | 'tight' | 'missed' {
  if (result.riskLevel === 'RED' || result.remainingBufferMinutes < 0) return 'missed';
  if (result.riskLevel === 'GREEN' && result.remainingBufferMinutes >= 10) return 'safe';
  return 'tight';
}

export function speak(text: string, lang: FogLang) {
  try {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = SPEECH_LANG[lang];
    const voice = window.speechSynthesis
      .getVoices()
      .find((v) => v.lang?.toLowerCase().startsWith(SPEECH_LANG[lang].slice(0, 2)));
    if (voice) u.voice = voice;
    u.rate = 0.98;
    window.speechSynthesis.speak(u);
  } catch {
    /* voice is best-effort */
  }
}

/* ---------------- Railway Radar (real map) ---------------- */

function RailwayRadar({ result, lang }: { result: CustomInterchangeResult; lang: FogLang }) {
  const t = stringsFor(lang);
  const stops = (result.stops || []).filter(
    (s): s is LiveStopInfo & { lat: number; lng: number } =>
      typeof s.lat === 'number' && typeof s.lng === 'number'
  );
  if (stops.length < 2) {
    return (
      <div className="rounded-2xl bg-white border border-[#1B3A5C]/12 p-4 text-xs text-[#1B3A5C]/75">
        <div className="font-display font-bold text-sm text-[#0E2238] flex items-center gap-2">
          <Radar className="w-4 h-4 text-[#0F766E]" /> {t.radar}
        </div>
        <p className="mt-1">{tr(lang, 'Map coordinates were not included in this live response.')}</p>
      </div>
    );
  }
  const currentIdx = stops.findIndex((s) => s.current);
  const trainIdx = currentIdx >= 0 ? currentIdx : Math.max(0, stops.filter((s) => s.passed).length - 1);
  const trainStop = stops[trainIdx];
  const verdict = verdictOf(result);

  const points: RealMapPoint[] = stops.map((s, i) => ({
    code: s.stationCode,
    name: s.stationName,
    lat: s.lat,
    lng: s.lng,
    kind:
      s.stationCode === result.interchangeCode
        ? 'interchange'
        : i === 0
        ? 'origin'
        : i === stops.length - 1
        ? 'destination'
        : i === trainIdx
        ? 'current'
        : 'stop',
    passed: s.passed,
    sta: s.sta,
    std: s.std,
    eta: s.eta,
    etd: s.etd,
    platform: s.platform,
    delayMinutes: s.delayMinutes
  }));

  const passedCoords = stops.slice(0, trainIdx + 1).map((s) => [s.lat, s.lng] as [number, number]);
  const upcomingCoords = stops.slice(trainIdx).map((s) => [s.lat, s.lng] as [number, number]);
  const segments: RealMapSegment[] = [];
  if (passedCoords.length >= 2) segments.push({ coords: passedCoords, color: '#0D9488', weight: 4.5 });
  if (upcomingCoords.length >= 2)
    segments.push({
      coords: upcomingCoords,
      color: verdict === 'missed' ? '#B91C1C' : verdict === 'tight' ? '#D97706' : '#1B3A5C',
      weight: 4.5
    });

  return (
    <div className="glass-card lift rounded-2xl p-4">
      <div className="font-display font-bold text-sm text-[#0E2238] flex items-center gap-2">
        <Radar className="w-4 h-4 text-[#0F766E]" /> {t.radar}
      </div>
      <p className="text-[11px] text-[#1B3A5C]/65 mt-0.5">{t.radarSub}</p>
      <div className="mt-2">
        <RealMap
          points={points}
          segments={segments}
          trains={
            trainStop
              ? [
                  {
                    lat: trainStop.lat,
                    lng: trainStop.lng,
                    label: result.train1Number,
                    sublabel:
                      result.train1DelayMinutes > 0 ? `+${result.train1DelayMinutes}m` : tr(lang, 'ON TIME')
                  }
                ]
              : []
          }
          ariaLabel={`${t.radar}: ${result.train1Number} route on a real map`}
          overlay={
            <div className="absolute top-2 left-12 z-[500] flex flex-wrap gap-1.5 max-w-[75%] pointer-events-none">
              <span className="rounded-full bg-[#0E2238]/92 text-[#F8FAFC] border border-[#D97706]/60 px-2.5 py-1 text-[10px] font-mono font-bold shadow">
                {result.train1Number} · {tf(lang, '{0} interchange', result.interchangeCode)} · {result.availableConnectionMinutes}m conn / {result.requiredTransferMinutes}m walk
              </span>
            </div>
          }
        />
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-[11px] text-[#1B3A5C]/75">
        <span><span className="inline-block w-2.5 h-2.5 rounded-full bg-[#0D9488] mr-1" />{tr(lang, 'Passed')}</span>
        <span><span className="inline-block w-2.5 h-2.5 rounded-full bg-[#F8FAFC] border border-[#1B3A5C] mr-1" />{tr(lang, 'Upcoming')}</span>
        <span><span className="inline-block w-2.5 h-2.5 rounded-full bg-[#D97706] mr-1" />{tf(lang, '{0} interchange', result.interchangeCode)}</span>
        <span>{result.train1CurrentStation}</span>
        <span className="text-[#1B3A5C]/55">{tr(lang, 'Drag to pan · tap a station for timings')}</span>
      </div>
    </div>
  );
}

/* ---------------- Recovery / alternatives ---------------- */

interface AltRoute {
  routeId: string;
  departureTime: string;
  expectedArrival: string;
  totalDurationMinutes: number;
  legs: Array<{ trainNumber: string; trainName: string; originStationCode: string; destinationStationCode: string }>;
}

function RecoveryTimeline({
  result,
  lang,
  autoLoad
}: {
  result: CustomInterchangeResult;
  lang: FogLang;
  autoLoad: boolean;
}) {
  const t = stringsFor(lang);
  const [routes, setRoutes] = useState<AltRoute[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [provider, setProvider] = useState<string | undefined>();
  const dest = result.destinationCode;

  const load = React.useCallback(async () => {
    if (!dest) return;
    setLoading(true);
    setError(null);
    try {
      const base = result.train2DepIso ? new Date(result.train2DepIso) : new Date();
      const ist = new Date(base.getTime() + 5.5 * 3600_000);
      const date = ist.toISOString().slice(0, 10);
      const res = await fetch(
        `/api/routes-between?from=${encodeURIComponent(result.interchangeCode)}&to=${encodeURIComponent(dest)}&date=${date}`
      );
      const body = await res.json();
      if (!res.ok || !body.ok) throw new Error(body.error || tr(lang, 'Alternatives unavailable right now.'));
      const depMs = result.train2DepIso ? new Date(result.train2DepIso).getTime() : Date.now();
      const list: AltRoute[] = (body.routes || [])
        .filter((r: AltRoute) => r.legs?.[0]?.trainNumber !== result.train2Number)
        .sort(
          (a: AltRoute, b: AltRoute) =>
            Math.abs(new Date(a.departureTime).getTime() - depMs) -
            Math.abs(new Date(b.departureTime).getTime() - depMs)
        )
        .slice(0, 4);
      setRoutes(list);
      setProvider(body.provider);
    } catch (e) {
      setError(e instanceof Error ? e.message : tr(lang, 'Alternatives unavailable right now.'));
    } finally {
      setLoading(false);
    }
  }, [dest, result.interchangeCode, result.train2DepIso, result.train2Number]);

  useEffect(() => {
    if (autoLoad && dest && routes === null && !loading) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoLoad, dest]);

  const clock = (iso: string) =>
    new Date(iso).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata'
    });

  return (
    <div className="rounded-2xl bg-white border border-[#1B3A5C]/12 p-4">
      <div className="font-display font-bold text-sm text-[#0E2238] flex items-center gap-2">
        <Route className="w-4 h-4 text-[#D97706]" /> {t.recovery}
        {provider && (
          <span className="px-2 py-0.5 rounded-full bg-[#0D9488]/20 text-[#115E59] font-mono text-[10px] font-bold">
            {t.via} {provider}
          </span>
        )}
      </div>
      <p className="text-[11px] text-[#1B3A5C]/65 mt-0.5">{t.recoverySub}</p>

      <ol className="mt-3 space-y-2 text-xs text-[#0E2238]">
        <li className="flex gap-2">
          <span className="mt-1 w-2 h-2 rounded-full bg-[#0D9488] shrink-0" />
          <span>
            {tf(lang, '{0} reaches {1} around', result.train1Number, result.interchangeName)}{' '}
            <strong>{result.interchangeEtaClock || '—'} IST</strong>
            {result.interchangePlatform ? ` · ${t.platform} ${result.interchangePlatform}` : ''}
          </span>
        </li>
        <li className="flex gap-2">
          <span className="mt-1 w-2 h-2 rounded-full bg-[#D97706] shrink-0" />
          <span>
            {tf(lang, 'Transfer needs ~{0} min · gap {1} min ·', result.requiredTransferMinutes, result.availableConnectionMinutes)}{' '}
            {result.remainingBufferMinutes >= 0
              ? tf(lang, '+{0} min spare', result.remainingBufferMinutes)
              : tf(lang, '{0} min short', Math.abs(result.remainingBufferMinutes))}
          </span>
        </li>
        <li className="flex gap-2">
          <span className="mt-1 w-2 h-2 rounded-full bg-[#1B3A5C] shrink-0" />
          <span>
            {tf(lang, '{0} departs {1} at', result.train2Number, result.interchangeCode)}{' '}
            <strong>{result.train2EtdClock || '—'} IST</strong>
            {dest ? ` ${tf(lang, 'towards {0}', dest)}` : ''}
          </span>
        </li>
      </ol>

      {!dest && <p className="mt-3 text-xs text-[#1B3A5C]/75">{t.needDestination}</p>}
      {dest && routes === null && !loading && (
        <button
          type="button"
          onClick={() => void load()}
          className="mt-3 px-3.5 py-2 rounded-lg bg-[#1B3A5C] text-[#F8FAFC] text-xs font-bold hover:bg-[#0E2238] transition"
        >
          {t.showAlternatives}
        </button>
      )}
      {loading && <RoutesSkeleton />}
      {error && (
        <p className="mt-3 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">{tr(lang, error)}</p>
      )}
      {routes !== null && routes.length === 0 && !loading && (
        <p className="mt-3 text-xs text-[#1B3A5C]/75">{t.noAlternatives}</p>
      )}
      {routes && routes.length > 0 && (
        <ul className="mt-3 space-y-2">
          {routes.map((r) => (
            <li
              key={r.routeId}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F8FAFC] border border-[#1B3A5C]/12 px-3.5 py-2.5 text-xs"
            >
              <span className="flex items-center gap-2 min-w-0">
                <TrainFront className="w-4 h-4 text-[#1B3A5C] shrink-0" />
                <span className="font-mono font-bold text-[#0E2238]">{r.legs[0]?.trainNumber}</span>
                <span className="truncate text-[#1B3A5C]">{r.legs[0]?.trainName}</span>
              </span>
              <span className="font-mono text-[#0E2238]">
                {clock(r.departureTime)} → {clock(r.expectedArrival)} IST ·{' '}
                {Math.floor(r.totalDurationMinutes / 60)}h {r.totalDurationMinutes % 60}m
              </span>
              {dest && r.legs[0]?.trainNumber && (
                <SeatCheck train={r.legs[0].trainNumber} from={result.interchangeCode} to={dest}
                  date={new Date(new Date(r.departureTime).getTime() + 5.5 * 3600_000).toISOString().slice(0, 10)} lang={lang} />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------------- Emergency card ---------------- */

export function EmergencyCard({ lang }: { lang: FogLang }) {
  const t = stringsFor(lang);
  return (
    <div className="rounded-2xl bg-[#F8FAFC] border border-[#1B3A5C]/15 p-4">
      <div className="font-display font-bold text-sm text-[#0E2238] flex items-center gap-2">
        <LifeBuoy className="w-4 h-4 text-[#D97706]" /> {t.emergency}
      </div>
      <p className="text-[11px] text-[#1B3A5C]/65 mt-0.5">{t.emergencySub}</p>
      <div className="flex flex-wrap gap-2 mt-3">
        <a
          href="tel:139"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1B3A5C] text-[#F8FAFC] text-xs font-bold hover:bg-[#0E2238] transition"
        >
          <Phone className="w-3.5 h-3.5" /> RailMadad 139
        </a>
        <a
          href="tel:112"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#1B3A5C]/25 text-[#0E2238] text-xs font-bold hover:bg-[#EEF2F7] transition"
        >
          <Phone className="w-3.5 h-3.5" /> {tr(lang, 'Emergency 112')}
        </a>
      </div>
      <p className="text-xs leading-relaxed text-[#1B3A5C] mt-3">{t.missedGuidance}</p>
    </div>
  );
}

/* ---------------- PNR checker ---------------- */

export function PnrChecker({ lang }: { lang: FogLang }) {
  const t = stringsFor(lang);
  const [pnr, setPnr] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);

  const check = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{10}$/.test(pnr)) {
      setError(tr(lang, 'Enter a valid 10-digit PNR number.'));
      return;
    }
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const res = await fetch(`/api/pnr?pnr=${encodeURIComponent(pnr)}`);
      const body = await res.json();
      if (!res.ok || !body.ok) throw new Error(body.error || tr(lang, 'PNR status unavailable right now.'));
      setData(body);
    } catch (err) {
      setError(err instanceof Error ? err.message : tr(lang, 'PNR status unavailable right now.'));
    } finally {
      setLoading(false);
    }
  };

  const d = data?.pnr;
  return (
    <div className="glass-panel rounded-2xl p-5 sm:p-6 border border-[#1B3A5C]/18">
      <h2 className="font-display font-bold text-lg text-[#0E2238]">{t.pnrTitle}</h2>
      <p className="text-xs text-[#1B3A5C]/75 mt-0.5">{t.pnrSub}</p>
      <form onSubmit={check} className="flex flex-wrap gap-2 mt-3">
        <input
          inputMode="numeric"
          maxLength={10}
          value={pnr}
          onChange={(e) => setPnr(e.target.value.replace(/\D/g, ''))}
          placeholder={t.pnrPlaceholder}
          className="flex-1 min-w-[180px] rounded-lg bg-white border border-[#1B3A5C]/20 px-3 py-2 text-sm font-mono font-bold text-[#0E2238]"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-[#F8FAFC] text-xs font-extrabold disabled:opacity-45 transition"
        >
          {loading ? t.checking : t.pnrCheck}
        </button>
      </form>
      {loading && <PnrSkeleton />}
      {error && (
        <p className="mt-3 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 flex gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" /> {tr(lang, error)}
        </p>
      )}
      {d && (
        <div className="mt-3 rounded-xl bg-[#F8FAFC] border border-[#1B3A5C]/15 p-4 text-xs space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display font-bold text-sm text-[#0E2238]">
              {d.trainNumber} {d.trainName}
            </span>
            {data.provider && (
              <span className="px-2 py-0.5 rounded-full bg-[#0D9488]/20 text-[#115E59] font-mono text-[10px] font-bold">
                {t.via} {data.provider}
              </span>
            )}
            {data.quota?.remaining !== undefined && (
              <span className="px-2 py-0.5 rounded-full bg-[#0D9488]/20 text-[#115E59] font-mono text-[10px] font-bold">
                {t.quota}: {data.quota.remaining}/{data.quota.limit ?? 500}
              </span>
            )}
          </div>
          <div className="text-[#1B3A5C]">
            {[d.journeyDate, d.fromStation && d.toStation ? `${d.fromStation} → ${d.toStation}` : '', d.classCode, d.chartStatus]
              .filter(Boolean)
              .join(' · ')}
          </div>
          {Array.isArray(d.passengers) && d.passengers.length > 0 && (
            <ul className="space-y-1">
              {d.passengers.map((p: any, i: number) => (
                <li key={i} className="flex flex-wrap justify-between gap-2 rounded-lg bg-white border border-[#1B3A5C]/10 px-3 py-2">
                  <span className="font-semibold text-[#0E2238]">{tf(lang, 'Passenger {0}', i + 1)}</span>
                  <span className="font-mono text-[#1B3A5C]">
                    {p.bookingStatus || '—'} → <strong className="text-[#0E2238]">{p.currentStatus || '—'}</strong>
                    {p.coach ? ` · ${p.coach}` : ''}
                    {p.berth ? `/${p.berth}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="text-[11px] text-[#1B3A5C]/65">{t.estimateNote}</p>
        </div>
      )}
    </div>
  );
}


/* ---------------- Background push toggle ---------------- */
function PushToggle({ result, lang }: { result: CustomInterchangeResult; lang: FogLang }) {
  const p = panelStrings(lang);
  const [state, setState] = useState<'off' | 'on' | 'busy' | 'denied' | 'unsupported' | 'ios-not-installed'>(() => {
    try { return window.localStorage.getItem('fogmode_push_on') ? 'on' : 'off'; } catch { return 'off'; }
  });
  if (!pushConfigured) {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-50 border border-amber-300 text-amber-950 text-[11px] font-semibold max-w-md">
        <BellRing className="w-3.5 h-3.5 shrink-0" /> {p.pushTitle}: {p.pushNotConfigured}
      </span>
    );
  }
  const toggle = async () => {
    if (state === 'on') { await unsubscribeFromPush(); setState('off'); return; }
    setState('busy');
    try {
      const base = result.train2DepIso ? new Date(result.train2DepIso) : new Date();
      const journeyDate = new Date(base.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);
      const r = await subscribeToPush({
        train1Number: result.train1Number, train2Number: result.train2Number,
        interchangeCode: result.interchangeCode, destinationCode: result.destinationCode,
        journeyDate, departIso: result.train2DepIso
      });
      setState(r === 'subscribed' ? 'on' : r === 'denied' ? 'denied' : r === 'ios-not-installed' ? 'ios-not-installed' : 'unsupported');
    } catch { setState('unsupported'); }
  };
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button type="button" onClick={() => void toggle()} disabled={state === 'busy'}
        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition active:scale-[0.97] disabled:opacity-50 ${state === 'on' ? 'bg-[#0D9488] text-[#F8FAFC]' : 'bg-white border border-[#1B3A5C]/25 text-[#0E2238] hover:bg-[#EEF2F7]'}`}>
        <BellRing className="w-3.5 h-3.5" /> {state === 'on' ? p.pushOn : p.pushOff}
      </button>
      {state === 'denied' && <span className="text-[11px] text-rose-800">{p.pushDenied}</span>}
      {state === 'unsupported' && <span className="text-[11px] text-rose-800">{p.pushUnsupported}</span>}
      {state === 'ios-not-installed' && <span className="text-[11px] text-rose-800">{p.pushIosInstall}</span>}
    </span>
  );
}

/* ---------------- Seat availability (recovery plans) ---------------- */
function SeatCheck({ train, from, to, date, lang }: { train: string; from: string; to: string; date: string; lang: FogLang }) {
  const p = panelStrings(lang);
  const [cls, setCls] = useState('SL');
  const [state, setState] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const [info, setInfo] = useState<any>(null);
  const check = async () => {
    setState('loading');
    try {
      const res = await fetch(`/api/seat-availability?train=${train}&from=${from}&to=${to}&date=${date}&class=${cls}&quota=GN`);
      const body = await res.json();
      if (!res.ok || !body.ok) throw new Error(body.error || 'unavailable');
      setInfo(body); setState('ok');
    } catch { setState('error'); }
  };
  return (
    <span className="flex flex-wrap items-center gap-1.5 w-full">
      <select value={cls} onChange={(e) => setCls(e.target.value)} aria-label={p.seats}
        className="rounded-lg border border-[#1B3A5C]/25 bg-white px-2 py-1.5 text-[11px] font-bold text-[#0E2238]">
        {['SL', '3A', '2A', '1A', '3E', 'CC', 'EC', '2S'].map((c) => <option key={c}>{c}</option>)}
      </select>
      <button type="button" onClick={() => void check()} disabled={state === 'loading'}
        className="px-2.5 py-1.5 rounded-lg bg-[#1B3A5C] text-[#F8FAFC] text-[11px] font-bold hover:bg-[#0E2238] active:scale-[0.97] transition disabled:opacity-50">
        {state === 'loading' ? p.loading : p.checkSeats}
      </button>
      {state === 'ok' && info?.classes?.map((c: any) => (
        <span key={c.classCode} className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${c.status === 'AVAILABLE' ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-950'}`}>
          {c.classCode}: {c.statusText}{typeof c.fare === 'number' ? ` · ₹${c.fare}` : ''}{typeof c.confirmationProbability === 'number' ? ` · ${c.confirmationProbability}% ${tr(lang, 'confirm')}` : ''}
        </span>
      ))}
      {state === 'ok' && <span className="text-[10px] text-[#1B3A5C]/60">{tr(lang, 'via')} {info.provider}{info.cached ? ` · ${tr(lang, 'cached')}` : ''}</span>}
      {state === 'error' && (
        <span className="text-[11px] text-[#1B3A5C]/80">{p.seatsUnavailable}{' '}
          <a className="underline font-bold" href="https://www.irctc.co.in/nget/train-search" target="_blank" rel="noreferrer">{p.bookIrctc} ↗</a>
        </span>
      )}
    </span>
  );
}

/* ---------------- Result extras: verdict, countdown, watch, share ---------------- */

interface PriorityAlert {
  id: string;
  priority: 'P1' | 'P2' | 'P3' | 'P4';
  text: string;
  at: number;
}

export function ResultExtras({
  result,
  lang,
  shareUrl,
  voiceEnabled,
  onToggleVoice,
  onRecheck,
  onSaveCheck
}: {
  result: CustomInterchangeResult;
  lang: FogLang;
  shareUrl: string;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  onRecheck: () => Promise<CustomInterchangeResult>;
  onSaveCheck: () => void;
}) {
  const t = stringsFor(lang);
  const verdict = verdictOf(result);
  const [now, setNow] = useState(Date.now());
  const [watching, setWatching] = useState(false);
  const [alerts, setAlerts] = useState<PriorityAlert[]>([]);
  const [copied, setCopied] = useState(false);
  const prevRef = useRef<CustomInterchangeResult>(result);
  const lastAlertRef = useRef<Record<string, number>>({});
  const spokenForRef = useRef<string>('');

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const verdictText =
    verdict === 'safe' ? t.safe : verdict === 'tight' ? t.tight : t.missed;
  const affordText =
    result.remainingBufferMinutes >= 0
      ? t.canAfford(result.remainingBufferMinutes)
      : t.shortBy(Math.abs(result.remainingBufferMinutes));

  // Speak the verdict once per result, only if the user enabled voice.
  useEffect(() => {
    if (!voiceEnabled) return;
    const key = `${result.train1Number}-${result.interchangeCode}-${result.fetchedAt || ''}-${result.remainingBufferMinutes}`;
    if (spokenForRef.current === key) return;
    spokenForRef.current = key;
    speak(
      `${verdictText}. ${affordText} ${result.train1Number} reaches ${result.interchangeName} around ${result.interchangeEtaClock || ''}. ${result.train2Number} departs at ${result.train2EtdClock || ''}.`,
      lang
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voiceEnabled, result]);

  const pushAlert = React.useCallback(
    (priority: PriorityAlert['priority'], text: string) => {
      const nowMs = Date.now();
      const last = lastAlertRef.current[text] || 0;
      if (nowMs - last < 10 * 60_000) return; // 10-min cooldown / dedupe
      lastAlertRef.current[text] = nowMs;
      setAlerts((prev) => [{ id: `${nowMs}-${text}`, priority, text, at: nowMs }, ...prev].slice(0, 6));
      if ('Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification(`FOG MODE ${priority}`, { body: text });
        } catch {
          /* ignore */
        }
      }
      if (voiceEnabled && (priority === 'P1' || priority === 'P2')) speak(text, lang);
    },
    [lang, voiceEnabled]
  );

  // Watch mode: re-check every 5 minutes (backend cache keeps quota low).
  useEffect(() => {
    if (!watching) return;
    prevRef.current = result;
    const id = window.setInterval(
      () => {
        void (async () => {
          try {
            const next = await onRecheck();
            if (!next.ok) return;
            const prev = prevRef.current;
            const prevVerdict = verdictOf(prev);
            const nextVerdict = verdictOf(next);
            if (next.train1Cancelled && !prev.train1Cancelled) {
              pushAlert('P1', tf(lang, 'Train {0} is reported cancelled.', next.train1Number));
            } else if (nextVerdict === 'missed' && prevVerdict !== 'missed') {
              pushAlert('P1', `${t.missed} at ${next.interchangeCode}. ${t.shortBy(Math.abs(next.remainingBufferMinutes))}`);
            } else if (
              next.interchangePlatform &&
              prev.interchangePlatform &&
              next.interchangePlatform !== prev.interchangePlatform
            ) {
              pushAlert(
                'P1',
                `${t.platform} change at ${next.interchangeCode}: ${prev.interchangePlatform} → ${next.interchangePlatform}.`
              );
            } else if (nextVerdict === 'tight' && prevVerdict === 'safe') {
              pushAlert('P2', `${t.tight} at ${next.interchangeCode}. ${t.canAfford(Math.max(0, next.remainingBufferMinutes))}`);
            } else if (Math.abs(next.train1DelayMinutes - prev.train1DelayMinutes) >= 10) {
              pushAlert(
                'P2',
                tf(lang, 'Delay changed: {0} now {1}.', next.train1Number, next.train1DelayMinutes > 0 ? `+${next.train1DelayMinutes} min` : t.onTime)
              );
            } else if (next.train1DelayMinutes !== prev.train1DelayMinutes) {
              pushAlert(
                'P3',
                `${next.train1Number} ${t.delay}: ${next.train1DelayMinutes > 0 ? `+${next.train1DelayMinutes} min` : t.onTime}.`
              );
            } else {
              pushAlert('P4', tf(lang, '{0} checked — no change. {1}.', next.train1Number, verdictText));
            }
            prevRef.current = next;
          } catch {
            /* keep watching quietly */
          }
        })();
      },
      5 * 60_000
    );
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watching]);

  const etaMs = result.interchangeEtaIso ? new Date(result.interchangeEtaIso).getTime() : undefined;
  const depMs = result.train2DepIso ? new Date(result.train2DepIso).getTime() : undefined;
  const updatedAgo = result.fetchedAt
    ? Math.max(0, Math.round((now - new Date(result.fetchedAt).getTime()) / 60000))
    : undefined;

  const verdictStyles =
    verdict === 'safe'
      ? 'bg-[#0D9488]/18 border-[#0D9488]/50 text-[#115E59]'
      : verdict === 'tight'
        ? 'bg-amber-50 border-amber-300 text-amber-950'
        : 'bg-rose-50 border-rose-300 text-rose-900';

  const whatsappText = encodeURIComponent(
    `FOG MODE: ${result.train1Number} → ${result.interchangeCode} → ${result.train2Number} — ${verdictText}. ${affordText} ${shareUrl}`
  );

  return (
    <div className="space-y-4">
      {/* Big verdict + countdown */}
      <div className={`rounded-2xl border-2 p-4 sm:p-5 verdict-glass ${verdictStyles}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              {verdict === 'safe' ? (
                <CheckCircle2 className="w-6 h-6" />
              ) : (
                <AlertTriangle className="w-6 h-6" />
              )}
              <span className="font-display font-extrabold text-xl sm:text-2xl">{verdictText}</span>
            </div>
            <p className="text-sm mt-1 font-medium">{affordText}</p>
            <div className="flex flex-wrap gap-1.5 mt-2">
              <span className="px-2 py-0.5 rounded-full bg-white/70 border border-current/20 font-mono text-[10px] font-bold">
                {result.cached || result.stale ? t.cached : t.live}
                {result.provider ? ` · ${t.via} ${result.provider}` : ''}
              </span>
              {updatedAgo !== undefined && (
                <span className="px-2 py-0.5 rounded-full bg-white/70 font-mono text-[10px] font-bold">
                  {t.updated} {updatedAgo === 0 ? tr(lang, 'just now') : tf(lang, '{0}m ago', updatedAgo)}
                </span>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl bg-white/75 border border-[#1B3A5C]/10 px-3 py-2 min-w-[118px]">
              <div className="text-[10px] font-mono font-bold uppercase text-[#1B3A5C]/70">{t.arrivesIn}</div>
              <div className="font-mono font-extrabold text-base text-[#0E2238]">
                <span className="tick-num">{etaMs ? fmtCountdown(etaMs - now) : '—'}</span>
              </div>
            </div>
            <div className="rounded-xl bg-white/75 border border-[#1B3A5C]/10 px-3 py-2 min-w-[118px]">
              <div className="text-[10px] font-mono font-bold uppercase text-[#1B3A5C]/70">{t.departsIn}</div>
              <div className="font-mono font-extrabold text-base text-[#0E2238]">
                <span className="tick-num">{depMs ? fmtCountdown(depMs - now) : '—'}</span>
              </div>
            </div>
          </div>
        </div>
        <p className="text-[11px] opacity-75 mt-2">{t.estimateNote}</p>
      </div>

      {/* Watch / voice / share row */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            if (!watching && 'Notification' in window && Notification.permission === 'default') {
              void Notification.requestPermission();
            }
            setWatching((w) => !w);
          }}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition ${
            watching
              ? 'bg-[#0D9488] text-[#F8FAFC]'
              : 'bg-white border border-[#1B3A5C]/25 text-[#0E2238] hover:bg-[#EEF2F7]'
          }`}
        >
          <BellRing className="w-3.5 h-3.5" /> {watching ? t.watching : t.watch}
        </button>
        <PushToggle result={result} lang={lang} />
        <button
          type="button"
          onClick={onToggleVoice}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition ${
            voiceEnabled
              ? 'bg-[#1B3A5C] text-[#F8FAFC]'
              : 'bg-white border border-[#1B3A5C]/25 text-[#0E2238] hover:bg-[#EEF2F7]'
          }`}
        >
          {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          {t.voice}
        </button>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(shareUrl).then(() => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 2000);
            });
          }}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#1B3A5C]/25 text-[#0E2238] text-xs font-bold hover:bg-[#EEF2F7] transition"
        >
          <Copy className="w-3.5 h-3.5" /> {copied ? t.copied : t.copyLink}
        </button>
        <a
          href={`https://wa.me/?text=${whatsappText}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#1B3A5C]/25 text-[#0E2238] text-xs font-bold hover:bg-[#EEF2F7] transition"
        >
          <MessageCircle className="w-3.5 h-3.5" /> {t.whatsapp}
        </a>
        <button
          type="button"
          onClick={onSaveCheck}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#1B3A5C]/25 text-[#0E2238] text-xs font-bold hover:bg-[#EEF2F7] transition"
        >
          <Share2 className="w-3.5 h-3.5" /> {t.saveCheck}
        </button>
      </div>

      {alerts.length > 0 && (
        <ul className="space-y-2">
          {alerts.map((a) => (
            <li
              key={a.id}
              className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                a.priority === 'P1'
                  ? 'bg-rose-50 border-rose-300 text-rose-900'
                  : a.priority === 'P2'
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : 'bg-[#F8FAFC] border-[#1B3A5C]/15 text-[#0E2238]'
              }`}
            >
              <span className="px-1.5 py-0.5 rounded bg-[#1B3A5C] text-[#F8FAFC] font-mono text-[10px] font-extrabold shrink-0">
                {a.priority}
              </span>
              <span>
                <strong>{t.alertNow}:</strong> {a.text}
              </span>
            </li>
          ))}
        </ul>
      )}

      <SmartPanel
        result={result}
        lang={lang}
        shareUrl={shareUrl}
        voiceEnabled={voiceEnabled}
        speakText={(text) => speak(text, lang)}
      />

      <React.Suspense fallback={null}>
        <CarePanel result={result} lang={lang} />
      </React.Suspense>

      <div className="grid lg:grid-cols-2 gap-4 items-start">
        <RailwayRadar result={result} lang={lang} />
        <div className="space-y-4">
          <RecoveryTimeline result={result} lang={lang} autoLoad={verdict !== 'safe'} />
          <EmergencyCard lang={lang} />
        </div>
      </div>
    </div>
  );
}
