import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Accessibility, AlertTriangle, Briefcase, CheckCircle2, CloudFog, Copy,
  HeartHandshake, IndianRupee, Info, MapPin, MessageCircle, Moon, Phone, Plus,
  ShieldCheck, Sparkles, Trash2, Users, Wallet
} from 'lucide-react';
import type { CustomInterchangeResult } from '../../context/FogModeContext';
import { stationCoords, stationName } from './stations';
import { crowdEstimate, stationTier, walkingEstimate } from './FogSmart';
import { Skel } from './Skeleton';
import { panelStrings, tr, tf, type FogLang } from './i18n';
import { confirmSharedReport, fetchSharedReports, postSharedReport, supabaseConfigured } from './supabase';

/* Passenger Care — 10 features. Honest labels: estimates are estimates,
   reports are on-device until a shared database is connected. */

const REPORTS_KEY = 'fogmode_passenger_reports_v1';
const CIRCLE_KEY = 'fogmode_trusted_circle_v1';
const LOST_KEY = 'fogmode_lost_found_v1';
const WEATHER_CACHE_KEY = 'fogmode_weather_cache_v1';
const REPORT_TTL_MS = 2 * 3600_000;

function load<T>(key: string, fallback: T): T {
  try { const raw = window.localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : fallback; }
  catch { return fallback; }
}
function save(key: string, value: unknown) {
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
}
function ago(ts: number): string {
  const m = Math.max(0, Math.round((Date.now() - ts) / 60000));
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.floor(m / 60)}h ${m % 60}m ago`;
}
function haversineKm(a: [number, number], b: [number, number]): number {
  const R = 6371, dLat = ((b[0] - a[0]) * Math.PI) / 180, dLng = ((b[1] - a[1]) * Math.PI) / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((a[0] * Math.PI) / 180) * Math.cos((b[0] * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(s)));
}

/* ---------------- 1. Passenger reports ---------------- */
type ReportType = 'platform' | 'crowding' | 'disruption' | 'cleanliness' | 'other';
interface PassengerReport {
  id: string; type: ReportType; stationCode: string; trainNumber?: string;
  detail: string; level?: 'Low' | 'Moderate' | 'High' | 'Very high';
  createdAt: number; expiresAt: number; confirmations: number; confirmedByMe?: boolean;
  source: 'on-device' | 'shared';
}
const REPORT_LABELS: Record<ReportType, string> = {
  platform: 'Platform change', crowding: 'Crowding', disruption: 'Disruption',
  cleanliness: 'Cleanliness', other: 'Other'
};

/* ---------------- 5. Weather ---------------- */
interface WeatherNow {
  tempC: number; humidity: number; precipMm: number; code: number;
  visibilityM: number; windKmh: number; precipProb?: number; fetchedAt: number;
}
function weatherRisk(w: WeatherNow): { level: 'Low' | 'Moderate' | 'High'; label: string; advice: string } {
  const fog = w.visibilityM < 1000, mist = w.visibilityM < 4000;
  const heavyRain = w.precipMm >= 4 || [65, 82, 95, 96, 99].includes(w.code);
  const rain = w.precipMm > 0.2 || [51, 53, 55, 61, 63, 80, 81].includes(w.code);
  const heat = w.tempC >= 42;
  if (fog) return { level: 'High', label: 'Dense fog — visibility under 1 km', advice: 'Fog slows trains and causes cascading delays in this region. Keep extra buffer, watch alerts, and warn your circle early.' };
  if (heavyRain) return { level: 'High', label: 'Heavy rain / thunderstorm', advice: 'Waterlogging and signal issues are possible. Expect slower running and crowded platforms; keep luggage covered and add transfer time.' };
  if (mist) return { level: 'Moderate', label: 'Mist / low visibility', advice: 'Trains may run cautiously, especially early morning. A small extra buffer is wise.' };
  if (rain) return { level: 'Moderate', label: 'Rain in the area', advice: 'Platforms get slippery and crowded. Walk carefully and allow a few extra minutes for transfer.' };
  if (heat) return { level: 'Moderate', label: 'Extreme heat', advice: 'Carry water, prefer shaded/waiting-room areas, and watch elderly co-passengers. Heat can also slow operations.' };
  return { level: 'Low', label: 'No major weather disruption expected', advice: 'Weather looks calm at the interchange. Normal buffer should be enough.' };
}
const WMO: Record<number, string> = { 0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Dense drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 80: 'Rain showers', 81: 'Rain showers', 82: 'Violent showers', 95: 'Thunderstorm', 96: 'Thunderstorm with hail', 99: 'Thunderstorm with hail' };

async function fetchWeather(code: string): Promise<WeatherNow | null> {
  const coords = stationCoords(code);
  if (!coords) return null;
  const cache = load<Record<string, WeatherNow>>(WEATHER_CACHE_KEY, {});
  const hit = cache[code.toUpperCase()];
  if (hit && Date.now() - hit.fetchedAt < 30 * 60000) return hit;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords[0]}&longitude=${coords[1]}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,visibility,wind_speed_10m&hourly=visibility,precipitation_probability&forecast_days=1&timezone=Asia%2FKolkata`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('weather unavailable');
  const j = await res.json();
  const c = j.current || {};
  const hourIdx = Array.isArray(j.hourly?.time) ? j.hourly.time.findIndex((t: string) => t >= String(c.time || '')) : -1;
  const w: WeatherNow = {
    tempC: c.temperature_2m, humidity: c.relative_humidity_2m, precipMm: c.precipitation ?? 0,
    code: c.weather_code ?? 0, visibilityM: c.visibility ?? 10000, windKmh: c.wind_speed_10m ?? 0,
    precipProb: hourIdx >= 0 ? j.hourly.precipitation_probability?.[hourIdx] : undefined,
    fetchedAt: Date.now()
  };
  cache[code.toUpperCase()] = w; save(WEATHER_CACHE_KEY, cache);
  return w;
}

/* ---------------- shared UI ---------------- */
const card = 'glass-card rounded-2xl border border-[#1B3A5C]/15 p-4 space-y-3';
const h3 = 'flex items-center gap-2 font-extrabold text-[#0E2238] text-sm';
const sub = 'text-xs text-[#1B3A5C]/75 leading-relaxed';
const input = 'w-full rounded-lg border border-[#1B3A5C]/25 bg-white px-3 py-2 text-sm text-[#0E2238] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/50';
const btn = 'inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0E2238] text-[#F8FAFC] text-xs font-bold hover:bg-[#1B3A5C] active:scale-[0.97] transition disabled:opacity-50';
const btnGhost = 'inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#1B3A5C]/25 text-[#0E2238] text-xs font-bold hover:bg-[#EEF2F7] active:scale-[0.97] transition';
const chip = 'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold';

export function CarePanel({ result, lang }: { result: CustomInterchangeResult; lang: FogLang }) {
  const p = panelStrings(lang);
  const [tab, setTab] = useState<'reports' | 'station' | 'care' | 'circle'>('reports');
  const ic = result.interchangeCode.toUpperCase();
  const icName = result.interchangeName || stationName(ic) || ic;
  const dest = (result.destinationCode || '').toUpperCase();
  const verdict = result.riskLevel === 'RED' || result.remainingBufferMinutes < 0 || result.train1Cancelled
    ? 'missed' : result.riskLevel === 'GREEN' && result.remainingBufferMinutes >= 10 ? 'safe' : 'tight';

  /* weather */
  const [weather, setWeather] = useState<WeatherNow | null>(null);
  const [destWeather, setDestWeather] = useState<WeatherNow | null>(null);
  const [weatherState, setWeatherState] = useState<'loading' | 'ok' | 'error' | 'nocoords'>('loading');
  useEffect(() => {
    let live = true;
    setWeatherState(stationCoords(ic) ? 'loading' : 'nocoords');
    fetchWeather(ic).then((w) => { if (live) { setWeather(w); setWeatherState(w ? 'ok' : 'nocoords'); } })
      .catch(() => { if (live) setWeatherState('error'); });
    if (dest && stationCoords(dest)) fetchWeather(dest).then((w) => { if (live) setDestWeather(w); }).catch(() => {});
    return () => { live = false; };
  }, [ic, dest]);
  const risk = weather ? weatherRisk(weather) : null;

  /* reports */
  const [reports, setReports] = useState<PassengerReport[]>(() =>
    load<PassengerReport[]>(REPORTS_KEY, []).filter((r) => r.expiresAt > Date.now()));
  const [sharedReports, setSharedReports] = useState<PassengerReport[]>([]);
  const [sharedError, setSharedError] = useState(false);
  useEffect(() => {
    if (!supabaseConfigured) return;
    let live = true;
    const loadShared = () => fetchSharedReports(ic)
      .then((rows) => {
        if (!live) return;
        setSharedError(false);
        setSharedReports(rows.map((r) => ({
          id: r.id, type: (['platform','crowding','disruption','cleanliness','other'].includes(r.category) ? r.category : 'other') as ReportType,
          stationCode: r.station_code, trainNumber: r.train_number || undefined, detail: r.message,
          level: (r.crowd_level as PassengerReport['level']) || undefined,
          createdAt: new Date(r.created_at).getTime(), expiresAt: new Date(r.expires_at).getTime(),
          confirmations: r.confirmations, source: 'shared' as const
        })));
      })
      .catch(() => { if (live) setSharedError(true); });
    loadShared();
    const id = window.setInterval(loadShared, 60_000);
    return () => { live = false; window.clearInterval(id); };
  }, [ic]);
  const [rType, setRType] = useState<ReportType>('crowding');
  const [rDetail, setRDetail] = useState('');
  const [rLevel, setRLevel] = useState<'Low' | 'Moderate' | 'High' | 'Very high'>('High');
  const persistReports = (next: PassengerReport[]) => { setReports(next); save(REPORTS_KEY, next); };
  const localStationReports = reports.filter((r) => r.stationCode === ic && r.expiresAt > Date.now());
  const stationReports = supabaseConfigured && !sharedError
    ? [...sharedReports, ...localStationReports.filter((l) => !sharedReports.some((x) => x.detail === l.detail && Math.abs(x.createdAt - l.createdAt) < 120_000))]
        .sort((a, b) => b.createdAt - a.createdAt)
    : localStationReports;
  const addReport = async () => {
    const detail = rDetail.trim() || (rType === 'crowding' ? `Crowding looks ${rLevel.toLowerCase()} at ${ic}` : REPORT_LABELS[rType]);
    setRDetail('');
    if (supabaseConfigured) {
      try {
        const row = await postSharedReport({
          station_code: ic, train_number: result.train1Number, category: rType,
          message: detail, crowd_level: rType === 'crowding' ? rLevel : undefined
        });
        if (row) {
          setSharedReports((prev) => [{
            id: row.id, type: rType, stationCode: ic, trainNumber: result.train1Number, detail,
            level: rType === 'crowding' ? rLevel : undefined,
            createdAt: new Date(row.created_at).getTime(), expiresAt: new Date(row.expires_at).getTime(),
            confirmations: 0, source: 'shared' as const
          }, ...prev]);
          return;
        }
      } catch { setSharedError(true); }
    }
    persistReports([{
      id: `rep_${Date.now()}`, type: rType, stationCode: ic, trainNumber: result.train1Number,
      detail, level: rType === 'crowding' ? rLevel : undefined,
      createdAt: Date.now(), expiresAt: Date.now() + REPORT_TTL_MS, confirmations: 0, source: 'on-device'
    }, ...reports.filter((r) => r.expiresAt > Date.now())]);
  };

  /* 2. crowd deepened: base + reports + weather */
  const crowd = useMemo(() => {
    const base = crowdEstimate(ic, result.interchangeEtaIso);
    const factors: Array<{ label: string; effect: string }> = [{ label: base.reason, effect: `base ${base.level}` }];
    let score = base.level === 'Very high' ? 4 : base.level === 'High' ? 3 : base.level === 'Moderate' ? 2 : 1;
    const crowdReports = stationReports.filter((r) => r.type === 'crowding');
    if (crowdReports.length) {
      const worst = crowdReports.some((r) => r.level === 'Very high') ? 2 : crowdReports.some((r) => r.level === 'High') ? 1 : 0;
      if (worst) { score += worst; factors.push({ label: `${crowdReports.length} passenger crowding report(s) on this device`, effect: `+${worst}` }); }
    }
    if (risk && risk.level !== 'Low') { score += 1; factors.push({ label: `Weather: ${risk.label}`, effect: '+1' }); }
    if (stationReports.some((r) => r.type === 'disruption')) { score += 1; factors.push({ label: 'Disruption reported at station', effect: '+1' }); }
    score = Math.max(1, Math.min(5, score));
    const level = score >= 5 ? 'Very high' : score === 4 ? 'Very high' : score === 3 ? 'High' : score === 2 ? 'Moderate' : 'Low';
    const factor = level === 'Very high' ? 1.55 : level === 'High' ? 1.35 : level === 'Moderate' ? 1.18 : 1;
    const walk = walkingEstimate(ic, { relation: 'unknown', luggage: 'medium', elderlyOrKids: false, pace: 'normal' }, factor);
    const walkCalm = walkingEstimate(ic, { relation: 'unknown', luggage: 'medium', elderlyOrKids: false, pace: 'normal' }, 1);
    return { level, factor, factors, walkMinutes: walk.minutes, extraMinutes: Math.max(0, Math.round((walk.minutes - walkCalm.minutes) * 10) / 10) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ic, result.interchangeEtaIso, reports, weather]);

  /* 3. accessibility */
  const [a11y, setA11y] = useState({ wheelchair: false, elderly: false, lowVision: false, heavyLuggage: false });
  const a11yExtra = (a11y.wheelchair ? 12 : 0) + (a11y.elderly ? 8 : 0) + (a11y.lowVision ? 6 : 0) + (a11y.heavyLuggage ? 5 : 0);

  /* 4. platform intelligence */
  const p1 = result.interchangePlatform, p2 = result.train2Platform;
  const platformImpact = useMemo(() => {
    if (p1 && p2 && p1 === p2) return { title: tf(lang, 'Same platform ({0}) — easiest transfer', p1), body: tr(lang, 'Stay on the same platform, move towards the coach position of your connecting train, and keep an eye on the board in case it changes.'), extra: 0 };
    if (p1 && p2) {
      const gap = Math.abs(parseInt(p1, 10) - parseInt(p2, 10)) || 2;
      const extra = Math.min(14, 3 + gap * 2);
      return { title: tf(lang, 'Platform {0} → Platform {1}', p1, p2), body: tf(lang, "You must cross via foot-over-bridge/subway. Estimated extra walk about {0} min at a normal pace (estimate — station layouts vary). Head for the bridge as soon as you alight; don't wait on the arrival platform.", extra), extra };
    }
    return { title: tr(lang, 'Platform not announced yet'), body: tr(lang, 'Check the departure board and listen for announcements as you arrive. Keep luggage ready near the door in the last 10 minutes so a late platform announcement doesn\'t cost you the connection.'), extra: 5 };
  }, [p1, p2, lang]);

  /* 8. cost guardian */
  const distKm = useMemo(() => {
    const a = stationCoords(ic), b = dest ? stationCoords(dest) : undefined;
    return a && b ? haversineKm(a, b) : 0;
  }, [ic, dest]);
  const [cabKm, setCabKm] = useState(0);
  const [cabRate, setCabRate] = useState(18);
  const [hotelCost, setHotelCost] = useState(1200);
  const [foodCost, setFoodCost] = useState(250);
  const [waitHours, setWaitHours] = useState(4);
  useEffect(() => { if (distKm && !cabKm) setCabKm(distKm); }, [distKm]); // eslint-disable-line
  const cabCost = Math.round((cabKm || 0) * cabRate);
  const costOptions = [
    { name: 'Wait for next train', cost: foodCost, time: `~${waitHours}h wait`, note: 'Food/water while waiting. Ask enquiry about rebooking on the next available train.' },
    { name: 'Retiring room / budget hotel + morning train', cost: hotelCost + foodCost, time: 'Overnight, rested', note: 'Station retiring rooms are usually cheapest; book at enquiry counter / IRCTC.' },
    { name: `Cab / taxi${cabKm ? ` (~${cabKm} km)` : ''}`, cost: cabCost, time: cabKm ? `~${Math.max(1, Math.round(cabKm / 45))}h by road` : 'Enter km', note: 'Fastest for short hops. Confirm fare before starting; prefer prepaid/official counters.' }
  ].sort((a, b) => a.cost - b.cost);

  /* 9. trusted circle */
  const [circle, setCircle] = useState<Array<{ name: string; phone: string }>>(() => load(CIRCLE_KEY, []));
  const [cName, setCName] = useState(''); const [cPhone, setCPhone] = useState('');
  const [template, setTemplate] = useState<'progress' | 'delayed' | 'arrived'>('progress');
  const persistCircle = (next: typeof circle) => { setCircle(next); save(CIRCLE_KEY, next); };
  const circleMsg = template === 'arrived'
    ? `Hi, I have reached ${icName} (${ic}) safely. Train ${result.train1Number} arrived${result.interchangeEtaClock ? ` around ${result.interchangeEtaClock} IST` : ''}. Connection ${result.train2Number} departs ${result.train2EtdClock || '—'} IST${p2 ? ` from platform ${p2}` : ''}. — via FOG MODE`
    : template === 'delayed'
      ? `Hi, my train ${result.train1Number} ${result.train1Name} is running ${result.train1DelayMinutes} min late, last seen at ${result.train1CurrentStation}. Expected at ${icName} around ${result.interchangeEtaClock || '—'} IST. Connection status: ${verdict === 'safe' ? 'safe' : verdict === 'tight' ? 'tight' : 'likely missed — arranging alternatives'}. I will keep updating. — via FOG MODE`
      : `Hi, journey update: train ${result.train1Number} ${result.train1Name}, ${result.train1DelayMinutes > 0 ? `${result.train1DelayMinutes} min late` : 'on time'}, currently near ${result.train1CurrentStation}. Reaches ${icName} (${ic}) around ${result.interchangeEtaClock || '—'} IST${p1 ? `, platform ${p1}` : ''}. Next train ${result.train2Number} at ${result.train2EtdClock || '—'} IST. Connection looks ${verdict}. — via FOG MODE`;
  const prevVerdict = useRef(verdict);
  const [verdictPrompt, setVerdictPrompt] = useState(false);
  useEffect(() => {
    if (prevVerdict.current !== verdict) { setVerdictPrompt(true); prevVerdict.current = verdict; }
  }, [verdict]);

  /* 10. lost & found */
  const [lost, setLost] = useState<Array<{ id: string; item: string; status: 'reported' | 'found' | 'closed'; createdAt: number; text: string }>>(() => load(LOST_KEY, []));
  const [lf, setLf] = useState({ item: '', coach: '', station: icName, time: '', desc: '', contact: '' });
  const [copied, setCopied] = useState('');
  const lostText = `Lost property report — Train ${result.train1Number} ${result.train1Name}\nItem: ${lf.item || '—'}\nCoach/seat: ${lf.coach || '—'}\nStation where lost/noticed: ${lf.station || icName} (${ic})\nApprox time: ${lf.time || '—'}\nDescription: ${lf.desc || '—'}\nContact: ${lf.contact || '—'}\nRequest: please check with train staff / station lost & found and inform me. (Prepared via FOG MODE)`;
  const copyText = async (text: string, tag: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(tag); setTimeout(() => setCopied(''), 2000); } catch { /* ignore */ }
  };

  const istHour = new Date(Date.now() + 5.5 * 3600_000).getUTCHours();
  const isNight = istHour >= 22 || istHour <= 5;
  const mapsSearch = (q: string) => `https://www.google.com/maps/search/${encodeURIComponent(`${q} near ${icName} railway station`)}`;

  const tabs = [
    { id: 'reports' as const, label: p.tabReports },
    { id: 'station' as const, label: p.tabStation },
    { id: 'care' as const, label: p.tabCare },
    { id: 'circle' as const, label: p.tabCircle }
  ];

  return (
    <section className="glass-card rounded-3xl border border-[#1B3A5C]/15 p-4 sm:p-5 space-y-4" aria-label={tr(lang, 'Passenger Care')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-extrabold text-[#0E2238]">
          <HeartHandshake className="w-5 h-5 text-[#D97706]" /> {p.careTitle}
          <span className={`${chip} bg-[#0D9488]/15 text-[#0D9488]`}>{tr(lang, '10 new')}</span>
        </h3>
        <span className="text-[11px] text-[#1B3A5C]/70">{tf(lang, 'at {0} ({1})', icName, ic)}</span>
      </div>
      <div className="flex flex-wrap gap-1.5" role="tablist">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold transition active:scale-[0.97] ${tab === t.id ? 'bg-[#0E2238] text-[#F8FAFC]' : 'bg-white border border-[#1B3A5C]/25 text-[#0E2238] hover:bg-[#EEF2F7]'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'reports' && (
        <div className="grid lg:grid-cols-2 gap-4 items-start">
          {/* 1 reports */}
          <div className={card}>
            <h4 className={h3}><Users className="w-4 h-4 text-[#D97706]" /> {p.reportsTitle}</h4>
            <p className={sub}>{tf(lang, 'Report what you see at {0}.', ic)} <strong>{supabaseConfigured && !sharedError ? p.sharedReports : p.onDeviceReports}</strong> {tr(lang, 'Reports expire after 2 hours.')}</p>
            <div className="grid grid-cols-2 gap-2">
              <select className={input} value={rType} onChange={(e) => setRType(e.target.value as ReportType)} aria-label={tr(lang, 'Report type')}>
                {(Object.keys(REPORT_LABELS) as ReportType[]).map((k) => <option key={k} value={k}>{tr(lang, REPORT_LABELS[k])}</option>)}
              </select>
              {rType === 'crowding' ? (
                <select className={input} value={rLevel} onChange={(e) => setRLevel(e.target.value as typeof rLevel)} aria-label={tr(lang, 'Crowding level')}>
                  {['Low', 'Moderate', 'High', 'Very high'].map((l) => <option key={l} value={l}>{tr(lang, l)}</option>)}
                </select>
              ) : <span className={`${sub} self-center`}>{tf(lang, 'Train {0} · {1}', result.train1Number, ic)}</span>}
            </div>
            <input className={input} value={rDetail} onChange={(e) => setRDetail(e.target.value)}
              placeholder={tr(lang, rType === 'platform' ? 'e.g. Moved to platform 4' : 'Add a short detail (optional)')} maxLength={140} />
            <button type="button" className={btn} onClick={addReport}><Plus className="w-3.5 h-3.5" /> {p.addReport}</button>
            {stationReports.length === 0 ? (
              <p className={sub}>{p.noReports}</p>
            ) : (
              <ul className="space-y-2">
                {stationReports.map((r) => (
                  <li key={r.id} className="rounded-xl bg-white/80 border border-[#1B3A5C]/12 px-3 py-2.5 text-xs space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`${chip} bg-[#D97706]/15 text-[#92400E]`}>{tr(lang, REPORT_LABELS[r.type])}{r.level ? ` · ${tr(lang, r.level)}` : ''}</span>
                      <span className="text-[#1B3A5C]/65">{tr(lang, ago(r.createdAt))} · {tr(lang, `expires ${ago(r.expiresAt - REPORT_TTL_MS)} from report`)}</span>
                    </div>
                    <p className="text-[#0E2238] font-medium">{tr(lang, r.detail)}</p>
                    <div className="flex gap-2">
                      <button type="button" className={btnGhost} disabled={r.confirmedByMe}
                        onClick={() => {
                          if (r.source === 'shared') {
                            setSharedReports((prev) => prev.map((x) => x.id === r.id ? { ...x, confirmations: x.confirmations + 1, confirmedByMe: true } : x));
                            confirmSharedReport(r.id).catch(() => setSharedError(true));
                          } else {
                            persistReports(reports.map((x) => x.id === r.id ? { ...x, confirmations: x.confirmations + 1, confirmedByMe: true } : x));
                          }
                        }}>
                        <CheckCircle2 className="w-3.5 h-3.5" /> {r.confirmedByMe ? `${p.confirmed} (${r.confirmations})` : `${p.iSeeThis} (${r.confirmations})`}
                      </button>
                      {r.source === 'on-device' && (
                        <button type="button" className={btnGhost} aria-label={tr(lang, 'Delete report')}
                          onClick={() => persistReports(reports.filter((x) => x.id !== r.id))}><Trash2 className="w-3.5 h-3.5" /></button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-4">
            {/* 5 weather */}
            <div className={card}>
              <h4 className={h3}><CloudFog className="w-4 h-4 text-[#0D9488]" /> {p.weatherTitle}</h4>
              {weatherState === 'loading' && <div className="space-y-2" aria-busy="true"><Skel className="h-4 w-2/3" /><Skel className="h-4 w-1/2" /><Skel className="h-10 w-full" /></div>}
              {weatherState === 'nocoords' && <p className={sub}>{tf(lang, 'Weather needs station coordinates, which we don’t have for {0} yet. Check the map links in Station Companion instead.', ic)}</p>}
              {weatherState === 'error' && <p className={sub}>{tr(lang, 'Weather service didn’t respond. Your train verdict above is unaffected — try again in a few minutes.')}</p>}
              {weatherState === 'ok' && weather && risk && (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    <span className={`${chip} ${risk.level === 'High' ? 'bg-rose-100 text-rose-900' : risk.level === 'Moderate' ? 'bg-amber-100 text-amber-950' : 'bg-emerald-100 text-emerald-900'}`}>{tf(lang, 'Disruption risk: {0}', tr(lang, risk.level))}</span>
                    <span className={`${chip} bg-[#1B3A5C]/10 text-[#0E2238]`}>{tr(lang, WMO[weather.code] || 'Weather')} · {Math.round(weather.tempC)}°C</span>
                    <span className={`${chip} bg-[#1B3A5C]/10 text-[#0E2238]`}>{tf(lang, 'Visibility {0} km', (weather.visibilityM / 1000).toFixed(1))}</span>
                    <span className={`${chip} bg-[#1B3A5C]/10 text-[#0E2238]`}>{tf(lang, 'Humidity {0}% · Wind {1} km/h', weather.humidity, Math.round(weather.windKmh))}</span>
                    {typeof weather.precipProb === 'number' && <span className={`${chip} bg-[#1B3A5C]/10 text-[#0E2238]`}>{tf(lang, 'Rain chance {0}%', weather.precipProb)}</span>}
                  </div>
                  <p className="text-xs font-bold text-[#0E2238]">{tf(lang, '{0} at {1}', tr(lang, risk.label), icName)}</p>
                  <p className={sub}>{tr(lang, risk.advice)}</p>
                  {destWeather && dest && <p className={sub}>{tf(lang, 'Destination {0}: {1}, {2}°C, visibility {3} km.', result.destinationName || dest, tr(lang, WMO[destWeather.code] || 'Weather'), Math.round(destWeather.tempC), (destWeather.visibilityM / 1000).toFixed(1))}</p>}
                  <p className="text-[11px] text-[#1B3A5C]/60">{tf(lang, 'Live forecast via Open-Meteo, updated {0}. Forecast, not a guarantee.', tr(lang, ago(weather.fetchedAt)))}</p>
                </>
              )}
            </div>

            {/* 2 crowd deepened */}
            <div className={card}>
              <h4 className={h3}><Users className="w-4 h-4 text-[#D97706]" /> {p.crowdTitle}</h4>
              <p className="text-xs text-[#0E2238]">{tf(lang, 'Crowd estimate at {0}:', ic)} <strong>{tr(lang, crowd.level)}</strong> · {tf(lang, 'transfer walk ≈')} <strong>{crowd.walkMinutes} min</strong>{crowd.extraMinutes > 0 ? <> (<strong>+{crowd.extraMinutes} min</strong> {tf(lang, 'due to crowd')})</> : ''} <span className="text-[#1B3A5C]/65">({tr(lang, 'estimate')})</span></p>
              <ul className="space-y-1">
                {crowd.factors.map((f, i) => (
                  <li key={i} className="flex justify-between gap-2 text-xs text-[#1B3A5C]/85"><span>{tr(lang, f.label)}</span><span className="font-mono font-bold">{f.effect}</span></li>
                ))}
              </ul>
              <p className={sub}>{tr(lang, 'Now factors station size, peak hours, weekend, your passenger reports and live weather. Add a crowding report to sharpen it.')}</p>
            </div>

            {/* 4 platform intelligence */}
            <div className={card}>
              <h4 className={h3}><Sparkles className="w-4 h-4 text-[#D97706]" /> {p.platformIntel}</h4>
              <p className="text-xs font-bold text-[#0E2238]">{tr(lang, platformImpact.title)}</p>
              <p className={sub}>{tr(lang, platformImpact.body)}</p>
              <p className={sub}>{tr(lang, 'Your buffer after transfer:')} <strong className="text-[#0E2238]">{result.remainingBufferMinutes} min</strong>. {platformImpact.extra > result.remainingBufferMinutes ? tr(lang, 'Platform walk alone may eat the buffer — move fast and keep watch alerts on; we alert you if the platform changes while watching.') : tr(lang, 'Buffer covers the platform walk. Keep watch alerts on — we alert you if the platform changes while watching.')}</p>
            </div>
          </div>
        </div>
      )}

      {tab === 'station' && (
        <div className="grid lg:grid-cols-2 gap-4 items-start">
          {/* 6 station companion */}
          <div className={card}>
            <h4 className={h3}><MapPin className="w-4 h-4 text-[#0D9488]" /> {p.stationCompanion} — {icName}</h4>
            <p className={sub}>{tr(lang, 'General guidance for Indian stations (exact locations vary — confirm on station boards / enquiry). Tap a facility to see it on Google Maps.')}</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                ['Washrooms', 'Usually on main platforms & waiting areas'],
                ['Food stalls', 'Platform stalls + food plaza near entrance'],
                ['Drinking water', 'Water booths / RO points on platforms'],
                ['Waiting room', 'Near main entrance; ticket may be required'],
                ['Cloak room', 'Near entrance/exit at larger stations'],
                ['Enquiry counter', 'Main concourse — first stop for help'],
                ['Medical help', 'Ask enquiry / station master; 139 can guide'],
                ['ATM / pharmacy', 'Usually outside main entrance']
              ].map(([name, hint]) => (
                <a key={name} href={mapsSearch(name)} target="_blank" rel="noreferrer"
                  className="rounded-xl bg-white/80 border border-[#1B3A5C]/12 px-3 py-2.5 hover:bg-[#EEF2F7] transition">
                  <span className="block text-xs font-extrabold text-[#0E2238]">{tr(lang, name)} ↗</span>
                  <span className="block text-[11px] text-[#1B3A5C]/70 mt-0.5">{tr(lang, hint)}</span>
                </a>
              ))}
            </div>
            <a href="tel:139" className={btn}><Phone className="w-3.5 h-3.5" /> RailMadad 139</a>
          </div>

          {/* 7 safe waiting */}
          <div className={card}>
            <h4 className={h3}><ShieldCheck className="w-4 h-4 text-[#0D9488]" /> {p.safeWaiting} {isNight && <span className={`${chip} bg-[#0E2238] text-[#F8FAFC]`}><Moon className="w-3 h-3" /> {p.nightMode}</span>}</h4>
            <ul className="space-y-1.5 text-xs text-[#1B3A5C]/90 leading-relaxed list-disc pl-4">
              <li>{tr(lang, 'Wait near the')} <strong>{tr(lang, 'enquiry counter, help desk or RPF post')}</strong> {tr(lang, '— staffed, well-lit areas.')}</li>
              <li>{tr(lang, 'Prefer the')} <strong>{tr(lang, 'main waiting room / ladies waiting room')}</strong> {tr(lang, 'over empty platform ends.')}</li>
              <li>{tr(lang, 'Stay where other passengers and CCTV are present; avoid isolated foot-over-bridge corners.')}</li>
              <li>{tr(lang, 'Keep phone charged, luggage close, and share your live status with your trusted circle.')}</li>
              {isNight && <li><strong>{tr(lang, 'Night:')}</strong> {tr(lang, 'avoid leaving the station alone for unknown hotels/cabs; use prepaid counters and share cab details with family before starting.')}</li>}
              {isNight && <li><strong>{tr(lang, 'Night:')}</strong> {tf(lang, 'if the station feels deserted, sit near the station master’s office and inform staff you are waiting for {0}.', result.train2Number)}</li>}
            </ul>
            <div className="flex flex-wrap gap-2">
              <a href="tel:112" className={btn}><Phone className="w-3.5 h-3.5" /> {tr(lang, 'Emergency 112')}</a>
              <a href="tel:139" className={btnGhost}><Phone className="w-3.5 h-3.5" /> RailMadad 139</a>
              <a className={btnGhost} target="_blank" rel="noreferrer"
                href={`https://wa.me/?text=${encodeURIComponent(`I am waiting at ${icName} (${ic}) for train ${result.train2Number}, departing ${result.train2EtdClock || '—'} IST${p2 ? ` from platform ${p2}` : ''}. Please stay in touch. — via FOG MODE`)}`}>
                <MessageCircle className="w-3.5 h-3.5" /> {tr(lang, 'Share waiting status')}
              </a>
            </div>
            <p className={sub}>{tr(lang, 'Sharing is always started by you — nothing is sent automatically.')}</p>
          </div>
        </div>
      )}

      {tab === 'care' && (
        <div className="grid lg:grid-cols-2 gap-4 items-start">
          {/* 3 accessibility */}
          <div className={card} style={{ fontSize: a11y.lowVision ? '1.05rem' : undefined }}>
            <h4 className={h3}><Accessibility className="w-4 h-4 text-[#0D9488]" /> {p.accessibility}</h4>
            <div className="grid grid-cols-2 gap-2">
              {([
                ['wheelchair', 'Wheelchair user'], ['elderly', 'Elderly passenger'],
                ['lowVision', 'Low vision'], ['heavyLuggage', 'Heavy luggage']
              ] as const).map(([key, label]) => (
                <button key={key} type="button" aria-pressed={a11y[key]}
                  onClick={() => setA11y({ ...a11y, [key]: !a11y[key] })}
                  className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition active:scale-[0.97] ${a11y[key] ? 'bg-[#0D9488] text-white border-[#0D9488]' : 'bg-white border-[#1B3A5C]/25 text-[#0E2238]'}`}>
                  {tr(lang, label)}
                </button>
              ))}
            </div>
            {a11yExtra > 0 ? (
              <p className="text-xs text-[#0E2238]">{tf(lang, 'Plan +{0} min extra transfer time at {1}. Your current buffer is {2} min —', a11yExtra, ic, result.remainingBufferMinutes)} {result.remainingBufferMinutes >= a11yExtra ? tr(lang, 'that covers it.') : <strong className="text-rose-700">{tr(lang, 'that may not be enough; consider the next connection or ask staff for help crossing.')}</strong>}</p>
            ) : <p className={sub}>{tr(lang, 'Select needs above to get a step-free transfer plan with extra time.')}</p>}
            <ul className="space-y-1.5 text-xs text-[#1B3A5C]/90 leading-relaxed list-disc pl-4">
              <li>{tr(lang, 'Prefer')} <strong>{tr(lang, 'lift / escalator / ramp')}</strong> {tr(lang, 'over stairs — availability varies by station, confirm at the enquiry counter on arrival (general guidance, not station-specific data).')}</li>
              {a11y.wheelchair && <li>{tf(lang, 'Book wheelchair assistance in advance via IRCTC / station help desk, or call RailMadad 139 before arrival so staff can meet train {0}.', result.train1Number)}</li>}
              {a11y.elderly && <li>{tr(lang, 'Ask co-passengers/TTE for help alighting; keep medicines and water in hand baggage, not in the suitcase.')}</li>}
              {a11y.lowVision && <li>{tf(lang, 'Use voice alerts in the checker, and ask staff to guide you to platform {0}. This panel uses larger text while Low vision is on.', p2 || tr(lang, 'of your connection'))}</li>}
              {a11y.heavyLuggage && <li>{tr(lang, 'Licensed porters (coolies) are available at most large stations — agree the rate before handing over luggage.')}</li>}
              <li>{tr(lang, 'Board from the coach-position board area early; accessible coaches are usually near the guard/TTE end — confirm with staff.')}</li>
            </ul>
            <a href="tel:139" className={btn}><Phone className="w-3.5 h-3.5" /> {tr(lang, 'Book assistance — 139')}</a>
          </div>

          {/* 8 cost guardian */}
          <div className={card}>
            <h4 className={h3}><Wallet className="w-4 h-4 text-[#D97706]" /> {p.costGuardian}</h4>
            <p className={sub}>{tf(lang, 'If the connection breaks at {0}, compare your options. All figures are editable estimates.', ic)}</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] font-bold text-[#1B3A5C]">
              <label>{tr(lang, 'Wait (hours)')}<input type="number" min={0} className={input} value={waitHours} onChange={(e) => setWaitHours(Number(e.target.value))} /></label>
              <label>{tr(lang, 'Food ₹')}<input type="number" min={0} className={input} value={foodCost} onChange={(e) => setFoodCost(Number(e.target.value))} /></label>
              <label>{tr(lang, 'Hotel/room ₹')}<input type="number" min={0} className={input} value={hotelCost} onChange={(e) => setHotelCost(Number(e.target.value))} /></label>
              <label>{tr(lang, 'Cab km')}<input type="number" min={0} className={input} value={cabKm} onChange={(e) => setCabKm(Number(e.target.value))} /></label>
              <label>{tr(lang, 'Cab ₹/km')}<input type="number" min={0} className={input} value={cabRate} onChange={(e) => setCabRate(Number(e.target.value))} /></label>
            </div>
            {distKm > 0 && dest && <p className={sub}>{tf(lang, 'Straight-line {0} → {1} ≈ {2} km (road distance will be more).', ic, dest, distKm)}</p>}
            <ul className="space-y-2">
              {costOptions.map((o, i) => (
                <li key={o.name} className="rounded-xl bg-white/80 border border-[#1B3A5C]/12 px-3 py-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-[#0E2238]">{tr(lang, o.name)}</strong>
                    <span className="font-mono font-extrabold text-[#0E2238] inline-flex items-center"><IndianRupee className="w-3.5 h-3.5" />{o.cost.toLocaleString('en-IN')}</span>
                  </div>
                  <p className={sub}>{tr(lang, o.time)} · {tr(lang, o.note)}</p>
                  {i === 0 && <span className={`${chip} bg-emerald-100 text-emerald-900 mt-1`}>{p.cheapest}</span>}
                  {o.name.startsWith('Cab') && cabKm > 0 && cabKm <= 250 && <span className={`${chip} bg-[#D97706]/15 text-[#92400E] mt-1 ml-1`}>{p.fastest}</span>}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {tab === 'circle' && (
        <div className="grid lg:grid-cols-2 gap-4 items-start">
          {/* 9 trusted circle */}
          <div className={card}>
            <h4 className={h3}><Users className="w-4 h-4 text-[#0D9488]" /> {p.trustedCircle}</h4>
            {verdictPrompt && (
              <div className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2.5 text-xs text-amber-950 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{tf(lang, 'Connection status changed to {0}. Send an update to your circle? Nothing sends without your tap.', tr(lang, verdict))}
                  <button type="button" className="ml-2 underline font-bold" onClick={() => setVerdictPrompt(false)}>{tr(lang, 'Dismiss')}</button></span>
              </div>
            )}
            <div className="flex gap-1.5">
              {(['progress', 'delayed', 'arrived'] as const).map((t) => (
                <button key={t} type="button" onClick={() => setTemplate(t)}
                  className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold capitalize transition ${template === t ? 'bg-[#0E2238] text-white' : 'bg-white border border-[#1B3A5C]/25 text-[#0E2238]'}`}>{tr(lang, t)}</button>
              ))}
            </div>
            <p className="rounded-xl bg-white/80 border border-[#1B3A5C]/12 px-3 py-2.5 text-xs text-[#0E2238] leading-relaxed">{tr(lang, circleMsg)}</p>
            <div className="grid grid-cols-2 gap-2">
              <input className={input} placeholder={tr(lang, 'Name')} value={cName} onChange={(e) => setCName(e.target.value)} />
              <input className={input} placeholder={tr(lang, 'Phone (with country code)')} inputMode="tel" value={cPhone} onChange={(e) => setCPhone(e.target.value)} />
            </div>
            <button type="button" className={btn} disabled={!cName.trim() || cPhone.replace(/\D/g, '').length < 10}
              onClick={() => { persistCircle([...circle, { name: cName.trim(), phone: cPhone.replace(/[^\d+]/g, '') }]); setCName(''); setCPhone(''); }}>
              <Plus className="w-3.5 h-3.5" /> {p.addToCircle}
            </button>
            {circle.length === 0 ? <p className={sub}>{tr(lang, 'Add family/friends once — then one tap sends them a ready update. Stored only on this device.')}</p> : (
              <ul className="space-y-2">
                {circle.map((c, i) => (
                  <li key={i} className="flex flex-wrap items-center gap-2 rounded-xl bg-white/80 border border-[#1B3A5C]/12 px-3 py-2 text-xs">
                    <strong className="text-[#0E2238] mr-auto">{c.name}</strong>
                    <a className={btnGhost} target="_blank" rel="noreferrer" href={`https://wa.me/${c.phone.replace(/\D/g, '')}?text=${encodeURIComponent(circleMsg)}`}><MessageCircle className="w-3.5 h-3.5" /> WhatsApp</a>
                    <a className={btnGhost} href={`sms:${c.phone}?&body=${encodeURIComponent(circleMsg)}`}>SMS</a>
                    <button type="button" className={btnGhost} aria-label={tf(lang, 'Remove {0}', c.name)} onClick={() => persistCircle(circle.filter((_, j) => j !== i))}><Trash2 className="w-3.5 h-3.5" /></button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 10 lost & found */}
          <div className={card}>
            <h4 className={h3}><Briefcase className="w-4 h-4 text-[#D97706]" /> {p.lostFound}</h4>
            <div className="grid grid-cols-2 gap-2">
              <input className={input} placeholder={tr(lang, 'Lost item *')} value={lf.item} onChange={(e) => setLf({ ...lf, item: e.target.value })} />
              <input className={input} placeholder={tr(lang, 'Coach / seat')} value={lf.coach} onChange={(e) => setLf({ ...lf, coach: e.target.value })} />
              <input className={input} placeholder={tr(lang, 'Station')} value={lf.station} onChange={(e) => setLf({ ...lf, station: e.target.value })} />
              <input className={input} placeholder={tr(lang, 'Approx time')} value={lf.time} onChange={(e) => setLf({ ...lf, time: e.target.value })} />
              <input className={`${input} col-span-2`} placeholder={tr(lang, 'Description (colour, brand, contents)')} value={lf.desc} onChange={(e) => setLf({ ...lf, desc: e.target.value })} />
              <input className={`${input} col-span-2`} placeholder={tr(lang, 'Your contact number')} inputMode="tel" value={lf.contact} onChange={(e) => setLf({ ...lf, contact: e.target.value })} />
            </div>
            <pre className="whitespace-pre-wrap rounded-xl bg-white/80 border border-[#1B3A5C]/12 px-3 py-2.5 text-[11px] text-[#0E2238] leading-relaxed">{lostText}</pre>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btn} disabled={!lf.item.trim()} onClick={() => copyText(lostText, 'lost')}>
                <Copy className="w-3.5 h-3.5" /> {copied === 'lost' ? p.copied : p.copyComplaint}
              </button>
              <a href="tel:139" className={btnGhost}><Phone className="w-3.5 h-3.5" /> {tr(lang, 'Call RailMadad 139')}</a>
              <button type="button" className={btnGhost} disabled={!lf.item.trim()}
                onClick={() => { const next = [{ id: `lost_${Date.now()}`, item: lf.item.trim(), status: 'reported' as const, createdAt: Date.now(), text: lostText }, ...lost]; setLost(next); save(LOST_KEY, next); }}>
                {p.saveReport}
              </button>
            </div>
            <ul className="space-y-1 text-xs text-[#1B3A5C]/85 list-disc pl-4">
              <li>{tr(lang, 'Report immediately — the train may still be reachable via the next station.')}</li>
              <li>{tr(lang, 'Keep your PNR/ticket ready; note coach and seat exactly.')}</li>
              <li>{tr(lang, 'For valuables, also file a GRP complaint at the station.')}</li>
            </ul>
            {lost.length > 0 && (
              <ul className="space-y-2">
                {lost.map((l) => (
                  <li key={l.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-white/80 border border-[#1B3A5C]/12 px-3 py-2 text-xs">
                    <strong className="text-[#0E2238] mr-auto">{l.item}</strong>
                    <span className="text-[#1B3A5C]/65">{tr(lang, ago(l.createdAt))}</span>
                    <select className="rounded-lg border border-[#1B3A5C]/25 bg-white px-2 py-1 text-xs font-bold" value={l.status}
                      onChange={(e) => { const next = lost.map((x) => x.id === l.id ? { ...x, status: e.target.value as typeof l.status } : x); setLost(next); save(LOST_KEY, next); }}>
                      <option value="reported">{tr(lang, 'Reported')}</option><option value="found">{tr(lang, 'Found')}</option><option value="closed">{tr(lang, 'Closed')}</option>
                    </select>
                    <button type="button" className={btnGhost} onClick={() => copyText(l.text, l.id)}><Copy className="w-3.5 h-3.5" />{copied === l.id ? tr(lang, 'Copied') : ''}</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      <p className="flex items-start gap-1.5 text-[11px] text-[#1B3A5C]/65">
        <Info className="w-3.5 h-3.5 shrink-0 mt-px" />
        {tr(lang, 'Passenger Care estimates are guidance, not guarantees.')} {tr(lang, supabaseConfigured ? 'Shared reports are visible to other passengers; circle contacts and lost-found records stay on this device.' : 'Reports, circle contacts and lost-found records stay on this device.')}
      </p>
    </section>
  );
}
