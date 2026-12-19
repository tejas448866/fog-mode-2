import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  Copy,
  Footprints,
  Gauge,
  LifeBuoy,
  MessageCircle,
  Phone,
  Route,
  Send,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrainFront,
  Trash2,
  Users,
  WifiOff
} from 'lucide-react';
import type { CustomInterchangeResult } from '../../context/FogModeContext';
import { stationName } from './stations';
import { panelStrings, stringsFor, tr, tf, type FogLang } from './i18n';

/* ------------------------------------------------------------------ */
/* Heuristics — honest estimates, labelled as such in the UI           */
/* ------------------------------------------------------------------ */

const MEGA = new Set(['NDLS','DLI','NZM','ANVT','HWH','SDAH','CSMT','LTT','MMCT','MAS','SBC','SC','HYB','PNBE','CNB','LKO','ADI','PUNE','BBS','VSKP','ERS','TVC','GHY','NJP','BSB','DDU','ET','NGP','BZA','JP','UMB','ASR','JAT','SUR','KYN','TNA','MS','YPR','SMVB']);
const LARGE = new Set(['AGC','MTJ','GWL','VGLJ','BPL','RKMP','BINA','CNB','ALD','PRYJ','JBP','KTE','BSP','R','DURG','WL','KCG','GNT','CBE','MDU','TPJ','CLT','MAJN','MYS','UBL','GTL','RU','TPTY','CTC','KGP','TATA','ROU','DHN','ASN','CDG','LDH','DDN','HW','MB','GKP','BJU','RNC','BRC','ST','RTM','INDB','UJN','AII','JU','KOTA','SWM','ALJN','TDL','GAYA','KOAA','BDTS','BKN','UDZ','SVDK','BE','CPR','MFP','SPJ','KIR','MLDT','NK','MMR','BSL','AK','WR','KZJ','KPD','JTJ','SA','ED','PGT','TCR','KCVL','MAQ','MAO','PNVL','LNL','BAY','RC','ASK','DVG','HAS','AJJ','VM','TJ','HTE','NED','GR','KNW','BPQ','G','NLR','TBM','KJM','DWR','BGM','OGL','GDR','AWY','QLN','ALLP','CAN','UD','RN','DD','AWB','LUR','BID','HPT','GDG','BJP','KPN','BWT','PER','TRL','VM','MV','KKDI','RMM','VPT','TN','CAPE']);

export type StationTier = 'mega' | 'large' | 'standard';
export function stationTier(code: string): StationTier {
  const c = code.toUpperCase();
  if (MEGA.has(c)) return 'mega';
  if (LARGE.has(c)) return 'large';
  return 'standard';
}

export interface CrowdEstimate {
  level: 'Low' | 'Moderate' | 'High' | 'Very high';
  factor: number; // walking-time multiplier
  reason: string;
}

export function crowdEstimate(code: string, atIso?: string): CrowdEstimate {
  const tier = stationTier(code);
  const at = atIso ? new Date(atIso) : new Date();
  const ist = new Date(at.getTime() + 5.5 * 3600_000);
  const hour = ist.getUTCHours();
  const day = ist.getUTCDay();
  let score = tier === 'mega' ? 2 : tier === 'large' ? 1 : 0;
  const peak = (hour >= 7 && hour <= 10) || (hour >= 17 && hour <= 21);
  const lateNight = hour >= 23 || hour <= 4;
  if (peak) score += 2;
  else if (hour >= 11 && hour <= 16) score += 1;
  if (lateNight) score -= 2;
  if (day === 0 || day === 6) score += 1;
  const level = score >= 4 ? 'Very high' : score === 3 ? 'High' : score === 2 ? 'Moderate' : 'Low';
  const factor = level === 'Very high' ? 1.55 : level === 'High' ? 1.35 : level === 'Moderate' ? 1.18 : 1;
  const reason = `${tier === 'mega' ? 'Major terminal' : tier === 'large' ? 'Large junction' : 'Smaller station'} · ${peak ? 'peak hours' : lateNight ? 'late night' : 'off-peak'}${day === 0 || day === 6 ? ' · weekend' : ''} (IST)`;
  return { level, factor, reason };
}

export interface WalkInputs {
  relation: 'same' | 'near' | 'far' | 'unknown';
  luggage: 'light' | 'medium' | 'heavy';
  elderlyOrKids: boolean;
  pace: 'slow' | 'normal' | 'brisk';
}

export function walkingEstimate(code: string, input: WalkInputs, crowdFactor: number) {
  const tier = stationTier(code);
  const baseDist =
    input.relation === 'same'
      ? 60
      : input.relation === 'near'
        ? tier === 'mega' ? 320 : tier === 'large' ? 240 : 160
        : input.relation === 'far'
          ? tier === 'mega' ? 650 : tier === 'large' ? 480 : 320
          : tier === 'mega' ? 450 : tier === 'large' ? 340 : 220;
  const speedMPerMin = input.pace === 'brisk' ? 92 : input.pace === 'slow' ? 52 : 72;
  let minutes = baseDist / speedMPerMin;
  if (input.relation !== 'same') minutes += tier === 'mega' ? 2.2 : tier === 'large' ? 1.6 : 1; // stairs / FOB / lift wait
  if (input.luggage === 'medium') minutes *= 1.12;
  if (input.luggage === 'heavy') minutes *= 1.28;
  if (input.elderlyOrKids) minutes *= 1.35;
  minutes *= crowdFactor;
  return { distanceM: baseDist, minutes: Math.max(1, Math.round(minutes * 10) / 10) };
}

export function confidenceScore(args: {
  bufferMinutes: number;
  delayMinutes: number;
  platformKnown: boolean;
  crowd: CrowdEstimate;
  walkMinutes: number;
  cancelled?: boolean;
}): { score: number; factors: Array<{ label: string; delta: number }> } {
  if (args.cancelled) return { score: 2, factors: [{ label: 'Train reported cancelled', delta: -95 }] };
  const factors: Array<{ label: string; delta: number }> = [];
  let score = 52;
  const slackDelta = Math.max(-48, Math.min(38, Math.round(args.bufferMinutes * 2.1)));
  factors.push({
    label: args.bufferMinutes >= 0 ? `${args.bufferMinutes} min spare after transfer` : `${Math.abs(args.bufferMinutes)} min short`,
    delta: slackDelta
  });
  score += slackDelta;
  if (args.delayMinutes > 0) {
    const d = -Math.min(16, Math.round(args.delayMinutes / 4));
    factors.push({ label: `Already delayed ${args.delayMinutes} min — more delay possible`, delta: d });
    score += d;
  } else {
    factors.push({ label: 'Running on time', delta: 6 });
    score += 6;
  }
  if (args.platformKnown) {
    factors.push({ label: 'Arrival platform known', delta: 5 });
    score += 5;
  } else {
    factors.push({ label: 'Platform not announced yet', delta: -6 });
    score -= 6;
  }
  const crowdDelta = args.crowd.level === 'Very high' ? -10 : args.crowd.level === 'High' ? -6 : args.crowd.level === 'Moderate' ? -3 : 3;
  factors.push({ label: `Crowd estimate: ${args.crowd.level}`, delta: crowdDelta });
  score += crowdDelta;
  if (args.walkMinutes >= 10) {
    factors.push({ label: `Long transfer walk (~${args.walkMinutes} min)`, delta: -5 });
    score -= 5;
  }
  return { score: Math.max(1, Math.min(99, Math.round(score))), factors };
}

function clockIST(ms: number): string {
  return new Date(ms).toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata'
  });
}

function verdictOf(result: CustomInterchangeResult): 'safe' | 'tight' | 'missed' {
  if (result.riskLevel === 'RED' || result.remainingBufferMinutes < 0 || result.train1Cancelled) return 'missed';
  if (result.riskLevel === 'GREEN' && result.remainingBufferMinutes >= 10) return 'safe';
  return 'tight';
}

interface PlanLeg { trainNumber: string; trainName: string; originStationCode: string; destinationStationCode: string }
interface Plan {
  id: string;
  title: string;
  legs: PlanLeg[];
  departureTime: string;
  expectedArrival: string;
  totalDurationMinutes: number;
  risk: 'Low' | 'Medium' | 'High';
  why: string;
  viaHub?: string;
  transferMinutes?: number;
}

interface Contact { name: string; phone: string }
const CONTACTS_KEY = 'fogmode_emergency_contacts_v1';
export const LAST_RESULT_KEY = 'fogmode_last_result_v1';

const HUBS = ['NDLS', 'VGLJ', 'BPL', 'ET', 'CNB', 'AGC', 'NGP', 'SC', 'MAS', 'SBC', 'HWH', 'LKO'];

async function fetchRoutes(from: string, to: string, date: string): Promise<any[]> {
  const res = await fetch(`/api/routes-between?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&date=${date}`);
  const body = await res.json();
  if (!res.ok || !body.ok) throw new Error(body.error || 'Routes unavailable right now.');
  return body.routes || [];
}

/* ------------------------------------------------------------------ */

export function SmartPanel({
  result,
  lang,
  shareUrl,
  voiceEnabled,
  speakText
}: {
  result: CustomInterchangeResult;
  lang: FogLang;
  shareUrl: string;
  voiceEnabled: boolean;
  speakText: (text: string) => void;
}) {
  const t = stringsFor(lang);
  const p = panelStrings(lang);
  const verdict = verdictOf(result);
  const [tab, setTab] = useState<'overview' | 'plan' | 'assistant' | 'share'>('overview');
  const [now, setNow] = useState(Date.now());
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);

  const [walk, setWalk] = useState<WalkInputs>({ relation: 'unknown', luggage: 'medium', elderlyOrKids: false, pace: 'normal' });
  const [whatIfDelay, setWhatIfDelay] = useState(0);
  const [whatIfBuffer, setWhatIfBuffer] = useState(5);

  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [plansLoading, setPlansLoading] = useState<string | null>(null);
  const [plansError, setPlansError] = useState<string | null>(null);

  const [contacts, setContacts] = useState<Contact[]>(() => {
    try { return JSON.parse(window.localStorage.getItem(CONTACTS_KEY) || '[]'); } catch { return []; }
  });
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [copied, setCopied] = useState(false);

  const [chat, setChat] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([]);
  const [chatInput, setChatInput] = useState('');

  const [recoveryArmed, setRecoveryArmed] = useState(true);
  const [recoveryStepsDone, setRecoveryStepsDone] = useState<Record<number, boolean>>({});
  const recoveryAnnouncedRef = useRef('');

  const [platformAlert, setPlatformAlert] = useState<string | null>(null);
  const prevPlatformRef = useRef<{ p1?: string; p2?: string; key: string }>({
    p1: result.interchangePlatform, p2: result.train2Platform,
    key: `${result.train1Number}-${result.interchangeCode}-${result.train2Number}`
  });

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30000);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.clearInterval(id); window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  // Persist last result for Offline Journey Protection.
  useEffect(() => {
    try {
      window.localStorage.setItem(LAST_RESULT_KEY, JSON.stringify({ result, savedAt: Date.now() }));
    } catch { /* ignore */ }
  }, [result]);

  // 1. Smart Platform Change Alert
  useEffect(() => {
    const key = `${result.train1Number}-${result.interchangeCode}-${result.train2Number}`;
    const prev = prevPlatformRef.current;
    if (prev.key === key) {
      const changes: string[] = [];
      if (prev.p1 && result.interchangePlatform && prev.p1 !== result.interchangePlatform) {
        changes.push(tf(lang, '{0} arrival platform at {1}: {2} → {3}', result.train1Number, result.interchangeCode, prev.p1, result.interchangePlatform));
      }
      if (prev.p2 && result.train2Platform && prev.p2 !== result.train2Platform) {
        changes.push(tf(lang, '{0} departure platform at {1}: {2} → {3}', result.train2Number, result.interchangeCode, prev.p2, result.train2Platform));
      }
      if (changes.length > 0) {
        const text = tf(lang, 'Platform change! {0}. Head to the new platform now.', changes.join('. '));
        setPlatformAlert(text);
        if ('Notification' in window && Notification.permission === 'granted') {
          try { new Notification(tr(lang, 'FOG MODE — Platform change'), { body: text }); } catch { /* ignore */ }
        }
        if (voiceEnabled) speakText(text);
      }
    }
    prevPlatformRef.current = { p1: result.interchangePlatform, p2: result.train2Platform, key };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result.interchangePlatform, result.train2Platform]);

  const crowd = useMemo(
    () => crowdEstimate(result.interchangeCode, result.interchangeEtaIso),
    [result.interchangeCode, result.interchangeEtaIso]
  );
  const walking = useMemo(
    () => walkingEstimate(result.interchangeCode, walk, crowd.factor),
    [result.interchangeCode, walk, crowd.factor]
  );
  // Buffer after replacing the default transfer estimate with the personalised walk.
  const personalBuffer = Math.round(
    result.availableConnectionMinutes - walking.minutes - 5
  );
  const confidence = useMemo(
    () => confidenceScore({
      bufferMinutes: personalBuffer,
      delayMinutes: result.train1DelayMinutes,
      platformKnown: Boolean(result.interchangePlatform),
      crowd,
      walkMinutes: walking.minutes,
      cancelled: result.train1Cancelled
    }),
    [personalBuffer, result.train1DelayMinutes, result.interchangePlatform, result.train1Cancelled, crowd, walking.minutes]
  );

  const etaMs = result.interchangeEtaIso ? new Date(result.interchangeEtaIso).getTime() : undefined;
  const depMs = result.train2DepIso ? new Date(result.train2DepIso).getTime() : undefined;

  // 10. Last Safe Departure Predictor
  const lastSafe = useMemo(() => {
    if (!depMs) return null;
    const latestArrival = depMs - (walking.minutes + 5) * 60000;
    const remainingRunMin = etaMs ? Math.max(0, Math.round((etaMs - now) / 60000)) : undefined;
    const decideBy = remainingRunMin !== undefined ? latestArrival - remainingRunMin * 60000 : undefined;
    return { latestArrival, remainingRunMin, decideBy };
  }, [depMs, etaMs, walking.minutes, now]);

  // 9. What-If simulator
  const whatIfBufferResult = Math.round(
    result.availableConnectionMinutes - whatIfDelay - walking.minutes - whatIfBuffer
  );
  const whatIfConfidence = confidenceScore({
    bufferMinutes: whatIfBufferResult,
    delayMinutes: result.train1DelayMinutes + whatIfDelay,
    platformKnown: Boolean(result.interchangePlatform),
    crowd, walkMinutes: walking.minutes, cancelled: result.train1Cancelled
  }).score;
  const whatIfVerdict = whatIfBufferResult < 0 ? 'Likely missed' : whatIfBufferResult >= 10 ? 'Safe' : 'Tight';

  const dest = result.destinationCode;
  const routeDate = useMemo(() => {
    const base = depMs ? new Date(depMs) : new Date();
    return new Date(base.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);
  }, [depMs]);

  // 2. AI Alternative Route Generator (smart ranking from live schedules)
  const generateDirectPlans = async () => {
    if (!dest) return;
    setPlansLoading('direct');
    setPlansError(null);
    try {
      const routes = await fetchRoutes(result.interchangeCode, dest, routeDate);
      const earliestBoardable = (etaMs ?? now) + walking.minutes * 60000;
      const direct: Plan[] = routes
        .filter((r: any) => r.legs?.[0]?.trainNumber !== result.train2Number)
        .map((r: any): Plan => {
          const dep = new Date(r.departureTime).getTime();
          const slack = Math.round((dep - earliestBoardable) / 60000);
          const risk: Plan['risk'] = slack < 0 ? 'High' : slack < 20 ? 'Medium' : 'Low';
          return {
            id: `direct-${r.routeId}`,
            title: `${r.legs[0]?.trainNumber} ${r.legs[0]?.trainName || ''}`.trim(),
            legs: r.legs,
            departureTime: r.departureTime,
            expectedArrival: r.expectedArrival,
            totalDurationMinutes: r.totalDurationMinutes,
            risk,
            why: slack < 0
              ? tf(lang, 'Leaves {0} min before you can realistically board — only if your train recovers time.', Math.abs(slack))
              : tf(lang, 'Direct train, {0} min boarding slack after your walk. No extra change.', slack)
          };
        })
        .sort((a, b) => new Date(a.expectedArrival).getTime() - new Date(b.expectedArrival).getTime())
        .slice(0, 5);
      setPlans(direct);
      if (direct.length === 0) setPlansError(tr(lang, 'No direct alternative trains found for this date. Try via-hub plans.'));
    } catch (e) {
      setPlansError(e instanceof Error ? e.message : tr(lang, 'Could not generate plans right now.'));
    } finally {
      setPlansLoading(null);
    }
  };

  const generateHubPlans = async () => {
    if (!dest) return;
    setPlansLoading('hub');
    setPlansError(null);
    try {
      const hubs = HUBS.filter((h) => h !== result.interchangeCode && h !== dest).slice(0, 2);
      const hubPlans: Plan[] = [];
      for (const hub of hubs) {
        const [leg1, leg2] = await Promise.all([
          fetchRoutes(result.interchangeCode, hub, routeDate).catch(() => []),
          fetchRoutes(hub, dest, routeDate).catch(() => [])
        ]);
        for (const a of leg1.slice(0, 4)) {
          const aArr = new Date(a.expectedArrival).getTime();
          const b = leg2
            .filter((r: any) => new Date(r.departureTime).getTime() >= aArr + 25 * 60000)
            .sort((x: any, y: any) => new Date(x.expectedArrival).getTime() - new Date(y.expectedArrival).getTime())[0];
          if (!b) continue;
          const transfer = Math.round((new Date(b.departureTime).getTime() - aArr) / 60000);
          hubPlans.push({
            id: `hub-${hub}-${a.routeId}-${b.routeId}`,
            title: tf(lang, 'Via {0} ({1})', stationName(hub) || hub, hub),
            legs: [...a.legs, ...b.legs],
            departureTime: a.departureTime,
            expectedArrival: b.expectedArrival,
            totalDurationMinutes: Math.round((new Date(b.expectedArrival).getTime() - new Date(a.departureTime).getTime()) / 60000),
            risk: transfer < 40 ? 'Medium' : 'Low',
            why: tf(lang, 'Two-leg plan via {0} with a {1} min change. Useful when direct trains are full or badly timed.', hub, transfer),
            viaHub: hub,
            transferMinutes: transfer
          });
          break;
        }
      }
      if (hubPlans.length === 0) {
        setPlansError(tr(lang, 'No workable via-hub plan found for the first two major hubs on this date.'));
      } else {
        setPlans((prev) => {
          const merged = [...(prev || []), ...hubPlans];
          const seen = new Set<string>();
          return merged
            .filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)))
            .sort((a, b) => new Date(a.expectedArrival).getTime() - new Date(b.expectedArrival).getTime())
            .slice(0, 7);
        });
      }
    } catch (e) {
      setPlansError(e instanceof Error ? e.message : tr(lang, 'Could not generate via-hub plans right now.'));
    } finally {
      setPlansLoading(null);
    }
  };

  const journeySummary =
    `FOG MODE journey update: ${result.train1Number} ${result.train1Name} is ${result.train1DelayMinutes > 0 ? `${result.train1DelayMinutes} min late` : 'on time'}, ` +
    `last seen at ${result.train1CurrentStation}. Reaches ${result.interchangeName} (${result.interchangeCode}) around ${result.interchangeEtaClock || '—'} IST` +
    `${result.interchangePlatform ? `, platform ${result.interchangePlatform}` : ''}. Connection ${result.train2Number} departs ${result.train2EtdClock || '—'} IST` +
    `${result.train2Platform ? ` from platform ${result.train2Platform}` : ''}. Verdict: ${verdict === 'safe' ? 'Safe' : verdict === 'tight' ? 'Tight' : 'Likely missed'} ` +
    `(confidence ${confidence.score}/100). Live link: ${shareUrl}`;

  // 11. {tr(lang, 'Automatic Journey Recovery Mode')}
  const recoveryActive = recoveryArmed && verdict !== 'safe';
  useEffect(() => {
    if (!recoveryActive) return;
    const key = `${result.train1Number}-${result.interchangeCode}-${verdict}-${result.remainingBufferMinutes}`;
    if (recoveryAnnouncedRef.current === key) return;
    recoveryAnnouncedRef.current = key;
    if (voiceEnabled) {
      speakText(tf(lang, 'Recovery mode. Your connection at {0} is {1}. Follow the checklist. Alternatives are being prepared.', result.interchangeName, tf(lang, verdict === 'missed' ? 'likely missed' : 'tight')));
    }
    if (dest && plans === null && !plansLoading) void generateDirectPlans();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recoveryActive, verdict]);

  const recoverySteps = [
    tr(lang, 'Stay calm — you have a plan. Keep your ticket and ID handy.'),
    result.interchangePlatform
      ? tf(lang, 'On arrival at {0}, you will be on platform {1}. {2}', result.interchangeCode, result.interchangePlatform, result.train2Platform ? tf(lang, 'Your connection leaves from platform {0}.', result.train2Platform) : tr(lang, 'Check the departure board for your connection platform.'))
      : tf(lang, 'On arrival at {0}, check the departure board immediately for {1}.', result.interchangeCode, result.train2Number),
    tf(lang, 'Walk: about {0} min ({1} m, {2} crowd estimate). Use the foot overbridge / lift, follow platform signs.', walking.minutes, walking.distanceM, tr(lang, crowd.level)),
    verdict === 'missed'
      ? tf(lang, 'Do not run for {0}. Pick the best alternative below, then visit the enquiry / TTE for endorsement if needed.', result.train2Number)
      : tf(lang, 'Move briskly but safely to {0}. If the gap closes, switch to the best alternative below.', result.train2Number),
    tr(lang, 'Tell family using Emergency Journey Sharing (Share tab) so they know the new plan.'),
    tr(lang, 'If stuck, call RailMadad 139 or go to the station enquiry counter.')
  ];
  const recoveryDoneCount = recoverySteps.filter((_, i) => recoveryStepsDone[i]).length;

  // 8. {p.tabAssistant} — AI Journey Recovery (rule-based on your live result)
  const answerQuestion = (raw: string): string => {
    const q = raw.toLowerCase();
    const verdictWord = tr(lang, verdict === 'safe' ? 'Safe' : verdict === 'tight' ? 'Tight' : 'Likely missed');
    if (q.includes('make it') || q.includes('will i') || q.includes('catch') || q.includes('पहुँच') || q.includes('तलुप') || q.includes('ತಲುಪ')) {
      return tf(lang, '{0} — confidence {1}/100. You reach {2} around {3} IST and {4} leaves at {5} IST. After your ~{6} min walk you have about {7} min spare. {8}',
        verdictWord, confidence.score, result.interchangeCode, result.interchangeEtaClock || '—', result.train2Number, result.train2EtdClock || '—', walking.minutes, personalBuffer,
        tr(lang, personalBuffer >= 10 ? 'Comfortable. Stay near the door before arrival.' : personalBuffer >= 0 ? 'Doable, but move as soon as the train stops.' : 'Realistically you will miss it — use an alternative plan from the Plan tab.'));
    }
    if (q.includes('delay') || q.includes('late') || q.includes('what if') || q.includes('grow') || q.includes('देरी') || q.includes('ವಿಳಂಬ')) {
      const afford = Math.max(0, personalBuffer);
      return tf(lang, 'You can absorb about {0} more minutes of delay before this connection breaks. Try the What-If simulator in the Plan tab: at +30 min extra delay your buffer becomes {1} min. {2}',
        afford, personalBuffer - 30, tr(lang, personalBuffer - 30 < 0 ? 'That would miss — keep an alternative ready.' : 'Still workable.'));
    }
    if (q.includes('alternative') || q.includes('backup') || q.includes('other train') || q.includes('plan') || q.includes('विकल्प') || q.includes('ಪರ್ಯಾಯ')) {
      if (plans && plans.length > 0) {
        const best = plans[0];
        return tf(lang, 'Best generated plan: {0}, departs {1} IST, arrives {2} IST ({3} risk). {4} See all plans in the Plan tab.',
          best.title, clockIST(new Date(best.departureTime).getTime()), clockIST(new Date(best.expectedArrival).getTime()), tr(lang, best.risk), best.why);
      }
      return dest
        ? tf(lang, 'Open the Plan tab and tap "Generate alternative plans" — I will rank direct trains from {0} to {1} by arrival time and boarding slack, and can add via-hub options.', result.interchangeCode, dest)
        : tf(lang, 'Add a destination station in the checker and I can generate ranked alternative plans from {0}.', result.interchangeCode);
    }
    if (q.includes('platform') || q.includes('where') || q.includes('go at') || q.includes('station') || q.includes('प्लेटफ़ॉर्म') || q.includes('ಪ್ಲಾಟ್')) {
      return tf(lang, 'At {0}: {1}. {2} Estimated walk {3} min over ~{4} m with {5} crowd. I will alert you here if the platform changes while watching.',
        result.interchangeName,
        result.interchangePlatform ? tf(lang, 'you arrive on platform {0}', result.interchangePlatform) : tr(lang, 'arrival platform is not announced yet — watch the board'),
        result.train2Platform ? tf(lang, '{0} departs from platform {1}.', result.train2Number, result.train2Platform) : tf(lang, "Check the board for {0}'s platform.", result.train2Number),
        walking.minutes, walking.distanceM, tr(lang, crowd.level));
    }
    if (q.includes('family') || q.includes('tell') || q.includes('share') || q.includes('whatsapp') || q.includes('परिवार') || q.includes('ಕುಟುಂಬ')) {
      return tf(lang, 'Use the Share tab — one tap sends this to family on WhatsApp: "{0}" You can also save emergency contacts there for direct wa.me links.', tr(lang, journeySummary));
    }
    if (q.includes('crowd') || q.includes('rush') || q.includes('भीड़') || q.includes('ಜನಸಂದಣಿ')) {
      return tf(lang, 'Crowd at {0} is estimated {1} ({2}). That is already included in your {3} min walk estimate. This is a heuristic estimate, not live crowd data.',
        result.interchangeCode, tr(lang, crowd.level), tr(lang, crowd.reason), walking.minutes);
    }
    if (q.includes('confidence') || q.includes('score') || q.includes('chance') || q.includes('विश्वास') || q.includes('ವಿಶ್ವಾಸ')) {
      return tf(lang, 'Confidence is {0}/100. Main factors: {1}.', confidence.score,
        confidence.factors.map((f) => `${tr(lang, f.label)} (${f.delta >= 0 ? '+' : ''}${f.delta})`).join('; '));
    }
    if (q.includes('offline') || q.includes('internet') || q.includes('network') || q.includes('ऑफ़लाइन') || q.includes('ಆಫ್‌ಲೈನ್')) {
      return tr(lang, 'Your last result is saved on this device. If you lose network, reopen FOG MODE and you will see the last known verdict, platform and plan with an "updated X ago" label. The app shell also works offline after the first load.');
    }
    if (q.includes('emergency') || q.includes('help') || q.includes('stuck') || q.includes('आपात') || q.includes('ತುರ್ತು')) {
      return tr(lang, 'Call RailMadad 139 for railway help, or 112 for emergencies. At the station, the enquiry counter and TTE can endorse your ticket for the next train if you miss the connection due to delay. Recovery Mode checklist is in this tab.');
    }
    return tf(lang, 'Based on your live result: {0}, confidence {1}/100, {2} {3}, reaching {4} ~{5} IST for {6} at {7} IST. Ask me about making it, alternatives, platforms, crowd, or what to tell family.',
      verdictWord, confidence.score, result.train1Number,
      result.train1DelayMinutes > 0 ? `+${result.train1DelayMinutes} min` : tf(lang, 'on time'),
      result.interchangeCode, result.interchangeEtaClock || '—', result.train2Number, result.train2EtdClock || '—');
  };

  const ask = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setChat((prev) => [...prev, { role: 'user', text: clean }, { role: 'assistant', text: answerQuestion(clean) }]);
    setChatInput('');
  };

  const saveContacts = (next: Contact[]) => {
    setContacts(next);
    try { window.localStorage.setItem(CONTACTS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  };

  const gaugeR = 52;
  const gaugeC = Math.PI * gaugeR;
  const gaugeColor = confidence.score >= 70 ? '#0F766E' : confidence.score >= 45 ? '#D97706' : '#E11D48';

  const tabs = [
    { id: 'overview' as const, label: p.tabConfidence, icon: Gauge },
    { id: 'plan' as const, label: p.tabPlans, icon: Route },
    { id: 'assistant' as const, label: p.tabAssistant, icon: Bot },
    { id: 'share' as const, label: p.tabShare, icon: Share2 }
  ];

  const selectCls = 'w-full rounded-lg bg-white border border-[#1B3A5C]/20 px-2.5 py-2 text-xs font-semibold text-[#0E2238]';
  const labelCls = 'block text-[10px] font-mono font-bold uppercase tracking-wide text-[#1B3A5C]/70 mb-1';

  return (
    <div className="glass-card rounded-2xl overflow-hidden rise-in">
      <div className="aurora px-4 sm:px-5 pt-4 pb-3 border-b border-[#1B3A5C]/10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display font-extrabold text-base text-[#0E2238] flex items-center gap-2">
            <Sparkles className="w-4.5 h-4.5 text-[#D97706]" /> {p.smartTitle}
          </h3>
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono text-[10px] font-bold ${online ? 'bg-[#0D9488]/15 text-[#115E59]' : 'bg-rose-100 text-rose-800'}`}>
            {online ? <ShieldCheck className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            {tr(lang, online ? 'Protected · last result saved offline' : 'Offline · showing last known')}
          </span>
        </div>
        <div className="flex gap-1.5 mt-3 overflow-x-auto pb-1" role="tablist" aria-label={tr(lang, 'Smart journey sections')}>
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold whitespace-nowrap transition lift ${
                tab === id ? 'bg-[#0E2238] text-[#F8FAFC] shadow-md shadow-[#0E2238]/25' : 'bg-white border border-[#1B3A5C]/18 text-[#1B3A5C] hover:bg-[#EEF2F7]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {label}
              {id === 'assistant' && recoveryActive && (
                <span className="w-2 h-2 rounded-full bg-[#F59E0B] animate-pulse" aria-label={tr(lang, 'Recovery mode active')} />
              )}
            </button>
          ))}
        </div>
      </div>

      {platformAlert && (
        <div className="mx-4 sm:mx-5 mt-4 rounded-xl border-2 border-[#D97706] bg-amber-50 px-4 py-3 text-sm font-bold text-amber-950 flex items-start gap-2 rise-in" role="alert">
          <AlertTriangle className="w-5 h-5 shrink-0 text-[#D97706]" />
          <span className="flex-1">{platformAlert}</span>
          <button type="button" onClick={() => setPlatformAlert(null)} className="text-xs font-extrabold underline">{tr(lang, 'Dismiss')}</button>
        </div>
      )}

      <div key={tab} className="tab-fade p-4 sm:p-5">
        {tab === 'overview' && (
          <div className="grid md:grid-cols-[220px_1fr] gap-5 items-start">
            {/* Confidence gauge */}
            <div className="text-center">
              <svg viewBox="0 0 140 84" className="w-44 mx-auto" role="img" aria-label={`Connection confidence ${confidence.score} out of 100`}>
                <path d="M 18 76 A 52 52 0 0 1 122 76" fill="none" stroke="#DCE6F2" strokeWidth="13" strokeLinecap="round" />
                <path
                  d="M 18 76 A 52 52 0 0 1 122 76"
                  fill="none"
                  stroke={gaugeColor}
                  strokeWidth="13"
                  strokeLinecap="round"
                  strokeDasharray={gaugeC}
                  strokeDashoffset={gaugeC * (1 - confidence.score / 100)}
                  className="gauge-arc"
                />
                <text x="70" y="66" textAnchor="middle" fontSize="30" fontWeight="800" fill="#0E2238" fontFamily="Plus Jakarta Sans, sans-serif">
                  {confidence.score}
                </text>
                <text x="70" y="80" textAnchor="middle" fontSize="9" fill="#1B3A5C" opacity="0.7">/ 100 CONFIDENCE</text>
              </svg>
              <ul className="text-left space-y-1 mt-2">
                {confidence.factors.map((f) => (
                  <li key={f.label} className="flex justify-between gap-2 text-[11px] text-[#1B3A5C]">
                    <span>{tr(lang, f.label)}</span>
                    <strong className={f.delta >= 0 ? 'text-[#0F766E]' : 'text-rose-700'}>
                      {f.delta >= 0 ? '+' : ''}{f.delta}
                    </strong>
                  </li>
                ))}
              </ul>
              <p className="text-[10px] text-[#1B3A5C]/60 mt-2">{tr(lang, 'Estimate from slack, delay, platform & crowd — not a guarantee.')}</p>
            </div>

            <div className="space-y-4">
              {/* Platform display */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#0E2238] text-[#F8FAFC] p-4 lift">
                  <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#2DD4BF]">{tf(lang, 'Arrive · {0}', result.train1Number)}</div>
                  <div className="font-display font-extrabold text-3xl mt-1">
                    {result.interchangePlatform ? `PF ${result.interchangePlatform}` : 'PF —'}
                  </div>
                  <div className="text-[11px] opacity-80 mt-0.5">
                    {result.interchangeCode} · {result.interchangeEtaClock || '—'} IST
                    {!result.interchangePlatform && ` · ${tf(lang, 'not announced yet')}`}
                  </div>
                </div>
                <div className="rounded-2xl bg-gradient-to-br from-[#D97706] to-[#B45309] text-white p-4 lift">
                  <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-100">{tf(lang, 'Depart · {0}', result.train2Number)}</div>
                  <div className="font-display font-extrabold text-3xl mt-1">
                    {result.train2Platform ? `PF ${result.train2Platform}` : 'PF —'}
                  </div>
                  <div className="text-[11px] opacity-90 mt-0.5">
                    {result.interchangeCode} · {result.train2EtdClock || '—'} IST
                    {!result.train2Platform && ` · ${tf(lang, 'check board / fetch Train 2 live')}`}
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-[#1B3A5C]/70 -mt-2">
                {tf(lang, 'Smart Platform Alert is armed: if either platform changes while you watch/re-check, you get a banner, browser notification{0} here.', voiceEnabled ? tf(lang, ' and voice announcement') : '')}
              </p>

              {/* Crowd + walking */}
              <div className="rounded-2xl bg-[#F8FAFC] border border-[#1B3A5C]/12 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-display font-bold text-sm text-[#0E2238] flex items-center gap-2">
                    <Footprints className="w-4 h-4 text-[#0F766E]" /> {tr(lang, 'Station Walking-Time Calculator')}
                  </h4>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0D9488]/15 text-[#115E59] text-[11px] font-bold">
                    <Users className="w-3.5 h-3.5" /> {tf(lang, 'Crowd: {0} (estimate)', tr(lang, crowd.level))}
                  </span>
                </div>
                <p className="text-[11px] text-[#1B3A5C]/65 mt-1">{tr(lang, crowd.reason)}. {tf(lang, 'Crowd-aware transfer prediction adjusts your walk by ×{0}.', crowd.factor)}</p>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 mt-3">
                  <div>
                    <label className={labelCls}>{tr(lang, 'Platform change')}</label>
                    <select className={selectCls} value={walk.relation} onChange={(e) => setWalk({ ...walk, relation: e.target.value as WalkInputs['relation'] })}>
                      <option value="same">{tr(lang, 'Same platform')}</option>
                      <option value="near">{tr(lang, 'Nearby platform')}</option>
                      <option value="far">{tr(lang, 'Far platform')}</option>
                      <option value="unknown">{tr(lang, 'Not sure yet')}</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>{tr(lang, 'Luggage')}</label>
                    <select className={selectCls} value={walk.luggage} onChange={(e) => setWalk({ ...walk, luggage: e.target.value as WalkInputs['luggage'] })}>
                      <option value="light">{tr(lang, 'Light / backpack')}</option>
                      <option value="medium">{tr(lang, 'Medium suitcase')}</option>
                      <option value="heavy">{tr(lang, 'Heavy / many bags')}</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>{tr(lang, 'Walking pace')}</label>
                    <select className={selectCls} value={walk.pace} onChange={(e) => setWalk({ ...walk, pace: e.target.value as WalkInputs['pace'] })}>
                      <option value="slow">{tr(lang, 'Slow & careful')}</option>
                      <option value="normal">{tr(lang, 'Normal')}</option>
                      <option value="brisk">{tr(lang, 'Brisk')}</option>
                    </select>
                  </div>
                  <label className="flex items-end gap-2 pb-2 text-xs font-semibold text-[#0E2238] cursor-pointer">
                    <input type="checkbox" checked={walk.elderlyOrKids} onChange={(e) => setWalk({ ...walk, elderlyOrKids: e.target.checked })} className="accent-[#0F766E] w-4 h-4" />
                    {tr(lang, 'Elderly / kids with me')}
                  </label>
                </div>
                <div className="flex flex-wrap gap-2 mt-3 text-xs">
                  <span className="px-3 py-1.5 rounded-full bg-[#0E2238] text-[#F8FAFC] font-bold">{tf(lang, 'Walk ≈ {0} min', walking.minutes)}</span>
                  <span className="px-3 py-1.5 rounded-full bg-white border border-[#1B3A5C]/18 font-semibold text-[#1B3A5C]">{tf(lang, 'Distance ≈ {0} m', walking.distanceM)}</span>
                  <span className={`px-3 py-1.5 rounded-full font-bold ${personalBuffer >= 0 ? 'bg-[#0D9488]/15 text-[#115E59]' : 'bg-rose-100 text-rose-800'}`}>
                    {tf(lang, 'Personal buffer: {0} min', personalBuffer >= 0 ? `+${personalBuffer}` : personalBuffer)}
                  </span>
                </div>
              </div>

              {/* Last safe */}
              {lastSafe && (
                <div className="rounded-2xl bg-[#EEF2F7] border border-[#1B3A5C]/12 p-4 flex gap-3">
                  <Clock className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
                  <div className="text-xs text-[#1B3A5C] space-y-1">
                    <div className="font-display font-bold text-sm text-[#0E2238]">{p.lastSafe}</div>
                    <p>
                      {tf(lang, 'Latest safe arrival at {0}:', result.interchangeCode)} <strong className="text-[#0E2238]">{clockIST(lastSafe.latestArrival)} IST</strong>
                      {' '}{tf(lang, '(connection minus {0} min walk + 5 min buffer).', walking.minutes)}
                    </p>
                    {lastSafe.decideBy !== undefined && (
                      <p>
                        {tr(lang, 'Decision deadline:')} <strong className="text-[#0E2238]">
                          {lastSafe.decideBy <= now ? tr(lang, 'decide now') : tf(lang, 'decide by {0} IST', clockIST(lastSafe.decideBy))}
                        </strong>
                        {' '}{tf(lang, '— after that, even on-time running from {0} cannot save this connection. Assumes remaining run time ≈ {1} min at current pace.', result.train1CurrentStation, lastSafe.remainingRunMin ?? '—')}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'plan' && (
          <div className="space-y-5">
            <div>
              <h4 className="font-display font-bold text-sm text-[#0E2238] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#D97706]" /> {tr(lang, 'AI Alternative Route Generator')}
              </h4>
              <p className="text-[11px] text-[#1B3A5C]/65 mt-1">
                {tr(lang, 'Smart-ranked from live schedules (RailCore/RailRadar, cached) by arrival time, boarding slack and change risk — not magic, and seat availability is not checked.')}
              </p>
              {!dest && <p className="text-xs text-[#1B3A5C] mt-2">{tr(lang, 'Add a destination station in the checker to generate plans.')}</p>}
              {dest && (
                <div className="flex flex-wrap gap-2 mt-3">
                  <button type="button" disabled={plansLoading !== null} onClick={() => void generateDirectPlans()} className="px-4 py-2.5 rounded-xl bg-[#0E2238] text-[#F8FAFC] text-xs font-extrabold hover:bg-[#1B3A5C] disabled:opacity-45 transition lift">
                    {plansLoading === 'direct' ? tr(lang, 'Generating…') : tf(lang, 'Generate plans {0} → {1}', result.interchangeCode, dest)}
                  </button>
                  <button type="button" disabled={plansLoading !== null} onClick={() => void generateHubPlans()} className="px-4 py-2.5 rounded-xl bg-white border border-[#1B3A5C]/25 text-[#0E2238] text-xs font-extrabold hover:bg-[#EEF2F7] disabled:opacity-45 transition lift">
                    {plansLoading === 'hub' ? tr(lang, 'Checking hubs…') : tr(lang, 'Add via-hub plans (cached lookups)')}
                  </button>
                </div>
              )}
              {plansError && <p className="mt-3 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">{tr(lang, plansError)}</p>}
              {plans && plans.length > 0 && (
                <ol className="mt-3 space-y-2.5">
                  {plans.map((p, i) => (
                    <li key={p.id} className="rounded-2xl bg-[#F8FAFC] border border-[#1B3A5C]/12 p-4 lift rise-in" style={{ animationDelay: `${i * 0.06}s` }}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-display font-bold text-sm text-[#0E2238] flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-[#D97706] text-white text-[11px] font-extrabold grid place-items-center">{i + 1}</span>
                          {p.title}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${p.risk === 'Low' ? 'bg-[#0D9488]/15 text-[#115E59]' : p.risk === 'Medium' ? 'bg-amber-100 text-amber-900' : 'bg-rose-100 text-rose-800'}`}>
                          {tf(lang, '{0} risk', tr(lang, p.risk))}
                        </span>
                      </div>
                      <div className="font-mono text-xs text-[#0E2238] mt-2">
                        {clockIST(new Date(p.departureTime).getTime())} → {clockIST(new Date(p.expectedArrival).getTime())} IST
                        {' · '}{Math.floor(p.totalDurationMinutes / 60)}h {p.totalDurationMinutes % 60}m
                        {p.transferMinutes !== undefined ? ` · ${tf(lang, '{0} min change at {1}', p.transferMinutes, p.viaHub ?? '')}` : ` · ${tr(lang, 'direct')}`}
                      </div>
                      <div className="text-[11px] text-[#1B3A5C]/75 mt-1">
                        {p.legs.map((l) => `${l.trainNumber} ${l.originStationCode}→${l.destinationStationCode}`).join('  ·  ')}
                      </div>
                      <p className="text-xs text-[#1B3A5C] mt-1.5"><strong>{tr(lang, 'Why this plan:')}</strong> {tr(lang, p.why)}</p>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            {/* What-if */}
            <div className="rounded-2xl bg-[#F8FAFC] border border-[#1B3A5C]/12 p-4">
              <h4 className="font-display font-bold text-sm text-[#0E2238] flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#0F766E]" /> {tr(lang, 'What-If Journey Simulator')}
              </h4>
              <div className="grid sm:grid-cols-2 gap-4 mt-3">
                <div>
                  <label className={labelCls}>{tf(lang, 'Extra delay: +{0} min', whatIfDelay)}</label>
                  <input type="range" min={0} max={120} step={5} value={whatIfDelay} onChange={(e) => setWhatIfDelay(Number(e.target.value))} className="fog-range w-full" aria-label={tr(lang, 'Extra delay minutes')} />
                </div>
                <div>
                  <label className={labelCls}>{tf(lang, 'Safety buffer I want: {0} min', whatIfBuffer)}</label>
                  <input type="range" min={0} max={30} step={1} value={whatIfBuffer} onChange={(e) => setWhatIfBuffer(Number(e.target.value))} className="fog-range w-full" aria-label={tr(lang, 'Safety buffer minutes')} />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-3 text-xs">
                <span className={`px-3 py-1.5 rounded-full font-extrabold ${whatIfVerdict === 'Safe' ? 'bg-[#0D9488]/15 text-[#115E59]' : whatIfVerdict === 'Tight' ? 'bg-amber-100 text-amber-900' : 'bg-rose-100 text-rose-800'}`}>
                  {tr(lang, whatIfVerdict)}
                </span>
                <span className="px-3 py-1.5 rounded-full bg-white border border-[#1B3A5C]/18 font-semibold text-[#1B3A5C]">
                  {tf(lang, 'Buffer {0} min', whatIfBufferResult >= 0 ? `+${whatIfBufferResult}` : whatIfBufferResult)}
                </span>
                <span className="px-3 py-1.5 rounded-full bg-white border border-[#1B3A5C]/18 font-semibold text-[#1B3A5C]">
                  {tf(lang, 'Confidence {0}/100', whatIfConfidence)}
                </span>
                <button type="button" onClick={() => { setWhatIfDelay(0); setWhatIfBuffer(5); }} className="px-3 py-1.5 rounded-full bg-[#0E2238] text-[#F8FAFC] font-bold lift">
                  {tr(lang, 'Reset')}
                </button>
              </div>
              <p className="text-[11px] text-[#1B3A5C]/60 mt-2">{tf(lang, 'Uses your walking estimate ({0} min). Simulation only — live data unchanged.', walking.minutes)}</p>
            </div>
          </div>
        )}

        {tab === 'assistant' && (
          <div className="space-y-5">
            {/* Recovery mode */}
            <div className={`rounded-2xl border p-4 ${recoveryActive ? 'bg-amber-50 border-amber-300' : 'bg-[#F8FAFC] border-[#1B3A5C]/12'}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-display font-bold text-sm text-[#0E2238] flex items-center gap-2">
                  <LifeBuoy className="w-4 h-4 text-[#D97706]" /> {tr(lang, 'Automatic Journey Recovery Mode')}
                  {recoveryActive && <span className="px-2 py-0.5 rounded-full bg-[#D97706] text-white text-[10px] font-extrabold animate-pulse">{tr(lang, 'ACTIVE')}</span>}
                </h4>
                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#0E2238] cursor-pointer">
                  <input type="checkbox" checked={recoveryArmed} onChange={(e) => setRecoveryArmed(e.target.checked)} className="accent-[#D97706] w-4 h-4" />
                  {tr(lang, 'Arm auto-recovery')}
                </label>
              </div>
              {recoveryActive ? (
                <>
                  <div className="mt-3 h-2 rounded-full bg-white overflow-hidden" aria-label={`Recovery progress ${recoveryDoneCount} of ${recoverySteps.length}`}>
                    <div className="h-full bg-gradient-to-r from-[#0D9488] to-[#F59E0B] transition-all duration-500" style={{ width: `${(recoveryDoneCount / recoverySteps.length) * 100}%` }} />
                  </div>
                  <ol className="mt-3 space-y-2">
                    {recoverySteps.map((step, i) => (
                      <li key={i}>
                        <label className="flex items-start gap-2.5 rounded-xl bg-white/80 border border-amber-200 px-3.5 py-2.5 text-xs text-[#0E2238] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(recoveryStepsDone[i])}
                            onChange={(e) => setRecoveryStepsDone((prev) => ({ ...prev, [i]: e.target.checked }))}
                            className="accent-[#0F766E] w-4 h-4 mt-0.5 shrink-0"
                          />
                          <span className={recoveryStepsDone[i] ? 'line-through opacity-60' : ''}>
                            <strong>{tf(lang, 'Step {0}.', i + 1)}</strong> {step}
                          </span>
                        </label>
                      </li>
                    ))}
                  </ol>
                  <div className="flex flex-wrap gap-2 mt-3">
                    <button type="button" onClick={() => setTab('plan')} className="px-3.5 py-2 rounded-lg bg-[#0E2238] text-[#F8FAFC] text-xs font-extrabold lift">{tr(lang, 'See alternative plans')}</button>
                    <button type="button" onClick={() => setTab('share')} className="px-3.5 py-2 rounded-lg bg-white border border-[#1B3A5C]/25 text-[#0E2238] text-xs font-extrabold lift">{tr(lang, 'Tell family now')}</button>
                    <a href="tel:139" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#1B3A5C]/25 text-[#0E2238] text-xs font-extrabold lift">
                      <Phone className="w-3.5 h-3.5" /> RailMadad 139
                    </a>
                  </div>
                </>
              ) : (
                <p className="text-xs text-[#1B3A5C] mt-2">
                  {recoveryArmed
                    ? tr(lang, 'Armed and calm. If this connection turns Tight or Likely missed, recovery mode auto-activates here with a step-by-step checklist, alternatives and family-sharing prompts.')
                    : tr(lang, 'Auto-recovery is off. Turn it on and FOG MODE will prepare a checklist and alternatives automatically if your connection is at risk.')}
                </p>
              )}
            </div>

            {/* Assistant chat */}
            <div>
              <h4 className="font-display font-bold text-sm text-[#0E2238] flex items-center gap-2">
                <Bot className="w-4 h-4 text-[#0F766E]" /> {p.tabAssistant} — AI Journey Recovery
              </h4>
              <p className="text-[11px] text-[#1B3A5C]/65 mt-1">
                {tr(lang, 'Answers from your live result, walking/crowd estimates and generated plans. Rule-based on-device — no external AI service, nothing leaves your phone.')}
              </p>
              <div className="flex flex-wrap gap-1.5 mt-3">
                {['Will I make it?', 'What if delay grows?', 'Best alternative?', 'Where do I go at the station?', 'What should I tell family?'].map((q) => (
                  <button key={q} type="button" onClick={() => ask(q)} className="px-3 py-1.5 rounded-full bg-[#EEF2F7] border border-[#1B3A5C]/15 text-[11px] font-bold text-[#1B3A5C] hover:bg-white transition lift">
                    {tr(lang, q)}
                  </button>
                ))}
              </div>
              {chat.length > 0 && (
                <div className="mt-3 space-y-2 max-h-80 overflow-auto pr-1" aria-live="polite">
                  {chat.map((m, i) => (
                    <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed rise-in ${
                        m.role === 'user'
                          ? 'bg-[#0E2238] text-[#F8FAFC] rounded-br-md'
                          : 'bg-[#F8FAFC] border border-[#1B3A5C]/12 text-[#0E2238] rounded-bl-md'
                      }`}>
                        {m.text}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <form
                className="flex gap-2 mt-3"
                onSubmit={(e) => { e.preventDefault(); ask(chatInput); }}
              >
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={tr(lang, 'Ask about platform, crowd, confidence, offline…')}
                  className="flex-1 min-w-0 rounded-xl bg-white border border-[#1B3A5C]/20 px-3.5 py-2.5 text-xs text-[#0E2238]"
                  aria-label={tr(lang, 'Ask the journey assistant')}
                />
                <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F766E] text-white text-xs font-extrabold hover:bg-[#115E59] transition lift">
                  <Send className="w-3.5 h-3.5" /> {tr(lang, 'Ask')}
                </button>
              </form>
            </div>
          </div>
        )}

        {tab === 'share' && (
          <div className="space-y-5">
            <div>
              <h4 className="font-display font-bold text-sm text-[#0E2238] flex items-center gap-2">
                <Share2 className="w-4 h-4 text-[#D97706]" /> {tr(lang, 'Emergency Journey Sharing')}
              </h4>
              <p className="text-[11px] text-[#1B3A5C]/65 mt-1">{tr(lang, 'One tap, only when you choose. Nothing is sent automatically.')}</p>
              <div className="rounded-xl bg-[#F8FAFC] border border-[#1B3A5C]/12 px-3.5 py-3 text-xs leading-relaxed text-[#0E2238] mt-3">
                {tr(lang, journeySummary)}
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                <a href={`https://wa.me/?text=${encodeURIComponent(journeySummary)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#0F766E] text-white text-xs font-extrabold lift">
                  <MessageCircle className="w-4 h-4" /> WhatsApp
                </a>
                <a href={`sms:?&body=${encodeURIComponent(journeySummary)}`} className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-[#1B3A5C]/25 text-[#0E2238] text-xs font-extrabold lift">
                  <Send className="w-4 h-4" /> SMS
                </a>
                <button
                  type="button"
                  onClick={() => void navigator.clipboard?.writeText(journeySummary).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 2000); })}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-[#1B3A5C]/25 text-[#0E2238] text-xs font-extrabold lift"
                >
                  <Copy className="w-4 h-4" /> {tr(lang, copied ? 'Copied' : 'Copy summary')}
                </button>
              </div>

              <div className="mt-4">
                <div className="text-xs font-bold text-[#0E2238]">{tr(lang, 'Emergency contacts (saved on this device only)')}</div>
                {contacts.length > 0 && (
                  <ul className="mt-2 space-y-2">
                    {contacts.map((c) => (
                      <li key={`${c.name}-${c.phone}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F8FAFC] border border-[#1B3A5C]/12 px-3.5 py-2.5 text-xs">
                        <span className="font-bold text-[#0E2238]">{c.name} <span className="font-mono font-semibold text-[#1B3A5C]/70">{c.phone}</span></span>
                        <span className="flex items-center gap-1.5">
                          <a href={`https://wa.me/${c.phone.replace(/\D/g, '')}?text=${encodeURIComponent(journeySummary)}`} target="_blank" rel="noreferrer" className="px-2.5 py-1.5 rounded-lg bg-[#0F766E] text-white font-extrabold">WhatsApp</a>
                          <a href={`tel:${c.phone.replace(/[^\d+]/g, '')}`} className="px-2.5 py-1.5 rounded-lg bg-white border border-[#1B3A5C]/25 font-extrabold text-[#0E2238]">{tr(lang, 'Call')}</a>
                          <button type="button" aria-label={tf(lang, 'Remove {0}', c.name)} onClick={() => saveContacts(contacts.filter((x) => x !== c))} className="p-1.5 rounded-lg hover:bg-white text-[#1B3A5C]/60">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                <form
                  className="flex flex-wrap gap-2 mt-2.5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const phone = contactPhone.trim();
                    if (!contactName.trim() || phone.replace(/\D/g, '').length < 10) return;
                    saveContacts([...contacts, { name: contactName.trim(), phone }].slice(0, 6));
                    setContactName('');
                    setContactPhone('');
                  }}
                >
                  <input value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder={tr(lang, 'Name (e.g. Amma)')} className="flex-1 min-w-[130px] rounded-lg bg-white border border-[#1B3A5C]/20 px-3 py-2 text-xs text-[#0E2238]" />
                  <input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder={tr(lang, 'Phone with country code')} inputMode="tel" className="flex-1 min-w-[160px] rounded-lg bg-white border border-[#1B3A5C]/20 px-3 py-2 text-xs font-mono text-[#0E2238]" />
                  <button type="submit" className="px-3.5 py-2 rounded-lg bg-[#0E2238] text-[#F8FAFC] text-xs font-extrabold lift">{tr(lang, 'Save contact')}</button>
                </form>
              </div>
            </div>

            <div className="rounded-2xl bg-[#EEF2F7] border border-[#1B3A5C]/12 p-4 flex gap-3">
              {online ? <CheckCircle2 className="w-5 h-5 text-[#0F766E] shrink-0" /> : <WifiOff className="w-5 h-5 text-rose-700 shrink-0" />}
              <div className="text-xs text-[#1B3A5C] space-y-1">
                <div className="font-display font-bold text-sm text-[#0E2238]">{p.offline}</div>
                <p>
                  {tf(lang, 'This result is saved on your device{0}. FOG MODE can be installed as an app (browser menu → Add to Home screen); the shell and your last known verdict, platform and plan open without network, clearly labelled with how old they are. Live train data is never faked offline.', result.fetchedAt ? tf(lang, ' (live data from {0} IST)', clockIST(new Date(result.fetchedAt).getTime())) : '')}
                </p>
                <p className="flex items-center gap-1.5 font-semibold text-[#0E2238]">
                  <TrainFront className="w-3.5 h-3.5" /> {tr(lang, online ? 'You are online — data can refresh.' : 'You are offline — last known data is protected.')}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
      <span className="sr-only">{t.platform}</span>
    </div>
  );
}
