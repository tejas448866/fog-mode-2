import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  CheckCircle2,
  Clock,
  Radar,
  Route,
  TrainFront,
  Trash2
} from 'lucide-react';
import { useFogMode, type CustomInterchangeResult } from '../context/FogModeContext';
import { RiskBadge } from './RiskBadges';
import { PnrChecker, ResultExtras, StationAutocomplete } from './fog/FogExtras';
import { ResultSkeleton } from './fog/Skeleton';
import { LAST_RESULT_KEY } from './fog/FogSmart';
import { resolveStationCode } from './fog/stations';
import { LANG_LABELS, loadLang, saveLang, stringsFor, tr, tf, type FogLang } from './fog/i18n';

interface SavedCheck {
  id: string;
  train1No: string;
  train1StartDay: number;
  interchangeCode: string;
  train2No: string;
  train2StartDay: number;
  fetchTrain2Live: boolean;
  train2ManualDepClock: string;
  destinationCode: string;
  at: number;
}

const RECENT_KEY = 'fogmode_recent_checks_v1';
const SAVED_KEY = 'fogmode_saved_checks_v1';

function loadChecks(key: string): SavedCheck[] {
  try {
    const raw = window.localStorage.getItem(key);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.slice(0, 6) : [];
  } catch {
    return [];
  }
}

function storeChecks(key: string, list: SavedCheck[]) {
  try {
    window.localStorage.setItem(key, JSON.stringify(list.slice(0, 6)));
  } catch {
    /* ignore */
  }
}

export function LiveConnectionChecker({ compact = false }: { compact?: boolean }) {
  const { checkCustomInterchangeConnection, liveSyncing, liveQuota, liveError, isOffline } =
    useFogMode();

  const paramsRef = useRef<URLSearchParams>(
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams()
  );
  const p = paramsRef.current;

  const [lang, setLang] = useState<FogLang>(() => loadLang());
  const t = stringsFor(lang);
  const [train1No, setTrain1No] = useState(p.get('t1') || '12002');
  const [train1StartDay, setTrain1StartDay] = useState(Number(p.get('d1') ?? 1) || 0);
  const [interchangeCode, setInterchangeCode] = useState(
    resolveStationCode(p.get('ic') || 'AGC')
  );
  const [train2No, setTrain2No] = useState(p.get('t2') || '12628');
  const [train2StartDay, setTrain2StartDay] = useState(Number(p.get('d2') ?? 0) || 0);
  const [fetchTrain2Live, setFetchTrain2Live] = useState(p.get('live2') === '1');
  const [train2ManualDepClock, setTrain2ManualDepClock] = useState(p.get('dep') || '09:50');
  const [destinationCode, setDestinationCode] = useState(
    resolveStationCode(p.get('dest') || 'RKMP')
  );
  const [enableBrowserAlert, setEnableBrowserAlert] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [result, setResult] = useState<CustomInterchangeResult | null>(null);
  const [lastSaved, setLastSaved] = useState<{ result: CustomInterchangeResult; savedAt: number } | null>(() => {
    try {
      const raw = window.localStorage.getItem(LAST_RESULT_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed?.result?.ok ? parsed : null;
    } catch {
      return null;
    }
  });
  const [restoredOffline, setRestoredOffline] = useState(false);
  const [recent, setRecent] = useState<SavedCheck[]>(() => loadChecks(RECENT_KEY));
  const [saved, setSaved] = useState<SavedCheck[]>(() => loadChecks(SAVED_KEY));
  const autoCheckedRef = useRef(false);

  const currentCheck = useCallback(
    (overrides?: Partial<SavedCheck>): SavedCheck => ({
      id: `${train1No}-${interchangeCode}-${train2No}-${destinationCode}`,
      train1No,
      train1StartDay,
      interchangeCode: resolveStationCode(interchangeCode),
      train2No,
      train2StartDay,
      fetchTrain2Live,
      train2ManualDepClock,
      destinationCode: resolveStationCode(destinationCode),
      at: Date.now(),
      ...overrides
    }),
    [
      train1No,
      train1StartDay,
      interchangeCode,
      train2No,
      train2StartDay,
      fetchTrain2Live,
      train2ManualDepClock,
      destinationCode
    ]
  );

  const runCheck = useCallback(
    async (check?: SavedCheck): Promise<CustomInterchangeResult> => {
      const c = check || currentCheck();
      const res = await checkCustomInterchangeConnection({
        train1No: c.train1No,
        train1StartDay: c.train1StartDay,
        interchangeCode: c.interchangeCode,
        train2No: c.train2No,
        train2StartDay: c.train2StartDay,
        fetchTrain2Live: c.fetchTrain2Live,
        train2ManualDepClock: c.train2ManualDepClock,
        destinationCode: c.destinationCode || undefined,
        enableBrowserAlert
      });
      setResult(res);
      setRestoredOffline(false);
      if (res.ok) {
        setRecent((prev) => {
          const next = [c, ...prev.filter((x) => x.id !== c.id)].slice(0, 6);
          storeChecks(RECENT_KEY, next);
          return next;
        });
      }
      return res;
    },
    [checkCustomInterchangeConnection, currentCheck, enableBrowserAlert]
  );

  // Shared link: auto-fill (above) and auto-check once when ?check=1 is present.
  useEffect(() => {
    if (autoCheckedRef.current) return;
    if (p.get('check') === '1' && p.get('t1') && p.get('ic') && p.get('t2')) {
      autoCheckedRef.current = true;
      void runCheck();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyCheck = (c: SavedCheck) => {
    setTrain1No(c.train1No);
    setTrain1StartDay(c.train1StartDay);
    setInterchangeCode(c.interchangeCode);
    setTrain2No(c.train2No);
    setTrain2StartDay(c.train2StartDay);
    setFetchTrain2Live(c.fetchTrain2Live);
    setTrain2ManualDepClock(c.train2ManualDepClock);
    setDestinationCode(c.destinationCode);
    void runCheck(c);
  };

  const shareUrl = (() => {
    const c = currentCheck();
    const qs = new URLSearchParams({
      t1: c.train1No,
      d1: String(c.train1StartDay),
      ic: c.interchangeCode,
      t2: c.train2No,
      d2: String(c.train2StartDay),
      dest: c.destinationCode,
      dep: c.train2ManualDepClock,
      check: '1'
    });
    if (c.fetchTrain2Live) qs.set('live2', '1');
    const base =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : 'https://fog-mode-2-rail.vercel.app/';
    return `${base}?${qs.toString()}`;
  })();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runCheck();
  };

  const checkList = (title: string, list: SavedCheck[], onDelete?: (id: string) => void) =>
    list.length > 0 && (
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-mono font-bold uppercase text-[#1B3A5C]/65">{title}:</span>
        {list.map((c) => (
          <span
            key={c.id}
            className="inline-flex items-center gap-1 rounded-full bg-[#EEF2F7] border border-[#1B3A5C]/15 pl-2.5 pr-1 py-1 text-[11px] font-mono font-semibold text-[#0E2238]"
          >
            <button type="button" onClick={() => applyCheck(c)} className="hover:underline">
              {c.train1No} → {c.interchangeCode} → {c.train2No}
            </button>
            {onDelete && (
              <button
                type="button"
                aria-label={tr(lang, 'Delete saved check')}
                onClick={() => onDelete(c.id)}
                className="p-0.5 rounded-full hover:bg-white text-[#1B3A5C]/60"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </span>
        ))}
      </div>
    );

  return (
    <div className="space-y-4">
      <div className="glass-panel rounded-2xl p-5 sm:p-6 border border-[#1B3A5C]/18 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#D97706] text-[#F8FAFC] font-mono text-[10px] font-bold uppercase tracking-wider">
                {tr(lang, 'CUSTOM TRAIN & INTERCHANGE CALCULATOR')}
              </span>
              {liveQuota?.remaining !== undefined && (
                <span className="px-2 py-0.5 rounded-full bg-[#0D9488]/20 text-[#115E59] font-mono text-[11px] font-bold">
                  {t.quota}: {liveQuota.remaining}/{liveQuota.limit ?? 500}
                  {liveQuota.cached ? ` · ${t.cached}` : ''}
                </span>
              )}
            </div>
            <h2 className="font-display font-bold text-lg sm:text-xl text-[#0E2238] mt-1">
              {t.checkerTitle}
            </h2>
            <p className="text-xs text-[#1B3A5C]/75 mt-0.5">{t.checkerSub}</p>
          </div>
          <div
            className="flex rounded-full bg-[#EEF2F7] border border-[#1B3A5C]/15 p-0.5"
            role="group"
            aria-label={tr(lang, 'Language')}
          >
            {(Object.keys(LANG_LABELS) as FogLang[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => {
                  setLang(l);
                  saveLang(l);
                }}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition ${
                  lang === l ? 'bg-[#1B3A5C] text-[#F8FAFC]' : 'text-[#1B3A5C] hover:bg-white'
                }`}
              >
                {LANG_LABELS[l]}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className={`grid gap-3 ${compact ? 'md:grid-cols-4' : 'sm:grid-cols-2 lg:grid-cols-4'}`}>
            <div className="glass-subtle lift p-3 rounded-xl space-y-1.5">
              <label className="block text-[11px] font-mono font-bold uppercase text-[#1B3A5C]/75">
                {t.train1}
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={5}
                required
                value={train1No}
                onChange={(e) => setTrain1No(e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 12002"
                className="w-full rounded-lg bg-white border border-[#1B3A5C]/20 px-3 py-2 text-sm font-mono font-bold text-[#0E2238]"
              />
              <select
                value={train1StartDay}
                onChange={(e) => setTrain1StartDay(Number(e.target.value))}
                className="w-full rounded-lg bg-white border border-[#1B3A5C]/15 px-2.5 py-1.5 text-[11px] text-[#1B3A5C]"
              >
                <option value={0}>{tr(lang, 'Started Today (0)')}</option>
                <option value={1}>{tr(lang, 'Started Yesterday (1)')}</option>
                <option value={2}>{tr(lang, 'Started 2 Days Ago (2)')}</option>
              </select>
            </div>

            <div className="glass-subtle lift p-3 rounded-xl space-y-1.5">
              <label className="block text-[11px] font-mono font-bold uppercase text-[#1B3A5C]/75">
                {t.interchange}
              </label>
              <StationAutocomplete
                value={interchangeCode}
                onChange={setInterchangeCode}
                placeholder="Agra or AGC"
                required
              />
              <div className="text-[11px] text-[#1B3A5C]/65">{t.stationHint}</div>
            </div>

            <div className="glass-subtle lift p-3 rounded-xl space-y-1.5">
              <label className="block text-[11px] font-mono font-bold uppercase text-[#1B3A5C]/75">
                {t.train2}
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={5}
                required
                value={train2No}
                onChange={(e) => setTrain2No(e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 12628"
                className="w-full rounded-lg bg-white border border-[#1B3A5C]/20 px-3 py-2 text-sm font-mono font-bold text-[#0E2238]"
              />
              {fetchTrain2Live ? (
                <select
                  value={train2StartDay}
                  onChange={(e) => setTrain2StartDay(Number(e.target.value))}
                  className="w-full rounded-lg bg-white border border-[#1B3A5C]/15 px-2.5 py-1.5 text-[11px] text-[#1B3A5C]"
                >
                  <option value={0}>{tr(lang, 'Train 2 Today (0)')}</option>
                  <option value={1}>{tr(lang, 'Train 2 Yesterday (1)')}</option>
                  <option value={2}>{tr(lang, 'Train 2 2 Days Ago (2)')}</option>
                </select>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-mono text-[#1B3A5C]/70 whitespace-nowrap">{tr(lang, 'Departs:')}</span>
                  <input
                    type="time"
                    value={train2ManualDepClock}
                    onChange={(e) => setTrain2ManualDepClock(e.target.value)}
                    className="w-full rounded-lg bg-white border border-[#1B3A5C]/15 px-2 py-1 text-xs font-mono text-[#0E2238]"
                  />
                </div>
              )}
            </div>

            <div className="glass-subtle lift p-3 rounded-xl space-y-1.5">
              <label className="block text-[11px] font-mono font-bold uppercase text-[#1B3A5C]/75">
                {t.destination}
              </label>
              <StationAutocomplete
                value={destinationCode}
                onChange={setDestinationCode}
                placeholder="Bhopal or RKMP"
              />
              <label className="flex items-center gap-1.5 text-[11px] text-[#0E2238] cursor-pointer pt-0.5">
                <input
                  type="checkbox"
                  checked={fetchTrain2Live}
                  onChange={(e) => setFetchTrain2Live(e.target.checked)}
                  className="accent-[#1B3A5C]"
                />
                <span>{tf(lang, 'Fetch Train 2 live too ({0} API call)', fetchTrain2Live ? '2' : '1')}</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0E2238] cursor-pointer">
              <input
                type="checkbox"
                checked={enableBrowserAlert}
                onChange={(e) => setEnableBrowserAlert(e.target.checked)}
                className="accent-[#D97706]"
              />
              <BellRing className="w-3.5 h-3.5 text-[#D97706]" />
              {tr(lang, 'Trigger instant Browser & In-App Delay Alert')}
            </label>

            <button
              type="submit"
              disabled={isOffline || liveSyncing}
              className="px-5 py-2.5 rounded-xl bg-[#D97706] hover:bg-[#B45309] border border-[#B45309] text-[#F8FAFC] text-xs sm:text-sm font-extrabold shadow-md shadow-[#D97706]/25 flex items-center gap-2 disabled:opacity-45 transition"
            >
              <Radar className={`w-4 h-4 ${liveSyncing ? 'animate-spin motion-reduce:animate-none' : ''}`} />
              {liveSyncing ? t.checking : t.check}
            </button>
          </div>
        </form>

        {checkList(t.saved, saved, (id) =>
          setSaved((prev) => {
            const next = prev.filter((x) => x.id !== id);
            storeChecks(SAVED_KEY, next);
            return next;
          })
        )}
        {checkList(t.recent, recent)}

        {!result && lastSaved && (
          <div className="p-3.5 rounded-xl bg-[#EEF2F7] border border-[#1B3A5C]/20 text-xs text-[#0E2238] flex flex-wrap items-center justify-between gap-2 rise-in">
            <span>
              <strong>{tr(lang, 'Offline Journey Protection:')}</strong> {tf(lang, 'last known check {0} → {1} → {2}, saved {3} min ago.', lastSaved.result.train1Number, lastSaved.result.interchangeCode, lastSaved.result.train2Number, Math.max(0, Math.round((Date.now() - lastSaved.savedAt) / 60000)))}
            </span>
            <button
              type="button"
              onClick={() => { setResult(lastSaved.result); setRestoredOffline(true); }}
              className="px-3 py-1.5 rounded-lg bg-[#0E2238] text-[#F8FAFC] font-extrabold lift"
            >
              {tr(lang, 'View last known')}
            </button>
          </div>
        )}
        {restoredOffline && result && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-semibold">
            {tr(lang, 'Showing last known result saved on this device — not live. Run a fresh check when you have network.')}
          </div>
        )}

        {liveSyncing && <ResultSkeleton />}

        {(liveError || (result && !result.ok)) && (
          <div className="p-3.5 rounded-xl bg-rose-100 border border-rose-300 text-rose-900 text-xs font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{tr(lang, result?.error || liveError || '')}</span>
          </div>
        )}

        {result?.ok && (
          <div className="glass-card rounded-2xl p-4 sm:p-5 space-y-4 result-reveal">
            <ResultExtras
              result={result}
              lang={lang}
              shareUrl={shareUrl}
              voiceEnabled={voiceEnabled}
              onToggleVoice={() => setVoiceEnabled((v) => !v)}
              onRecheck={() => runCheck()}
              onSaveCheck={() =>
                setSaved((prev) => {
                  const c = currentCheck();
                  const next = [c, ...prev.filter((x) => x.id !== c.id)].slice(0, 6);
                  storeChecks(SAVED_KEY, next);
                  return next;
                })
              }
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <TrainFront className="w-5 h-5 text-[#1B3A5C]" />
                <span className="font-display font-bold text-base text-[#0E2238]">
                  {result.train1Number} ({result.train1Name}) → {result.interchangeName} (
                  {result.interchangeCode}) → {result.train2Number}
                </span>
                {result.cached && (
                  <span className="px-2 py-0.5 rounded bg-[#0D9488]/20 text-[#115E59] font-mono text-[10px] font-bold">
                    {t.cached} {tf(lang, '(0 CALLS USED)')}
                  </span>
                )}
              </div>
              <RiskBadge level={result.riskLevel} />
            </div>

            <div className="grid sm:grid-cols-3 gap-3 text-xs">
              <div className="glass-subtle lift p-3.5 rounded-xl">
                <div className="text-[#1B3A5C]/65">{tf(lang, 'Train {0} Delay', result.train1Number)}</div>
                <div
                  className={`font-mono text-lg font-extrabold mt-0.5 ${
                    result.train1DelayMinutes > 0 ? 'text-amber-700' : 'text-[#0F766E]'
                  }`}
                >
                  {result.train1DelayMinutes > 0
                    ? tf(lang, '+{0} min delayed', result.train1DelayMinutes)
                    : t.onTime.toUpperCase()}
                </div>
                <div className="text-[11px] text-[#1B3A5C]/70 mt-1">
                  {tr(lang, 'Last seen:')} {result.train1CurrentStation}{' '}
                  {result.train1StatusAsOf ? `(${result.train1StatusAsOf})` : ''}
                </div>
              </div>

              <div className="glass-subtle lift p-3.5 rounded-xl">
                <div className="text-[#1B3A5C]/65">{tf(lang, 'Reaches {0} At', result.interchangeCode)}</div>
                <div className="font-mono text-lg font-extrabold text-[#0E2238] mt-0.5 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#D97706]" />
                  {result.interchangeEtaClock || '—'} IST
                </div>
                <div className="text-[11px] text-[#1B3A5C]/70 mt-1">
                  {tr(lang, 'Scheduled:')} {result.interchangeStaClock || '—'} • {t.platform}{' '}
                  {result.interchangePlatform || tr(lang, 'TBD')}
                </div>
              </div>

              <div className="glass-subtle lift p-3.5 rounded-xl">
                <div className="text-[#1B3A5C]/65">
                  {tf(lang, 'Transfer to {0} ({1} Dep)', result.train2Number, result.train2EtdClock || '—')}
                </div>
                <div
                  className={`font-mono text-lg font-extrabold mt-0.5 ${
                    result.remainingBufferMinutes >= 0 ? 'text-[#0F766E]' : 'text-rose-700'
                  }`}
                >
                  {tf(lang, '{0}m gap •', result.availableConnectionMinutes)}{' '}
                  {result.remainingBufferMinutes >= 0
                    ? tf(lang, '+{0}m safe', result.remainingBufferMinutes)
                    : tf(lang, '{0}m SHORT', result.remainingBufferMinutes)}
                </div>
                <div className="text-[11px] text-[#1B3A5C]/70 mt-1">
                  {tf(lang, 'Needs ~{0}m walk + safety buffer', result.requiredTransferMinutes)}
                </div>
              </div>
            </div>

            <div
              className={`p-3.5 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-3 ${
                result.riskLevel === 'GREEN'
                  ? 'bg-[#0D9488]/18 border-[#0D9488]/50 text-[#115E59]'
                  : 'bg-amber-50 border-amber-300 text-amber-950'
              }`}
            >
              <div className="flex items-start gap-2 max-w-2xl">
                {result.riskLevel === 'GREEN' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#0F766E]" />
                ) : (
                  <BellRing className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" />
                )}
                <span className="font-medium leading-relaxed">{tr(lang, result.alertMessage)}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {result.journeyId && (
                  <Link
                    to={`/journeys/${result.journeyId}`}
                    className="px-3 py-1.5 rounded-lg bg-[#1B3A5C] text-[#F8FAFC] font-bold hover:bg-[#0E2238] inline-flex items-center gap-1"
                  >
                    {tr(lang, 'Open Monitor')} <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
                <Link
                  to="/routes"
                  className="px-3 py-1.5 rounded-lg bg-[#D97706] text-[#F8FAFC] font-bold hover:bg-[#B45309] inline-flex items-center gap-1"
                >
                  <Route className="w-3.5 h-3.5" /> {tr(lang, 'Backup Trains')}
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      <PnrChecker lang={lang} />
    </div>
  );
}
