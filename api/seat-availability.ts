declare const process: { env: Record<string, string | undefined> };

/**
 * Seat availability for recovery plans.
 * RailRadar primary (seats included on its free plan, docs 2026-12-19),
 * RailCore fallback (seats are Starter+ there; free key gets a plan error,
 * which we surface honestly). Nothing is invented: unavailable stays
 * unavailable, with an IRCTC link in the UI.
 * Cached 30 min per train+from+to+date+class+quota to protect quota.
 */

interface ApiReq {
  method?: string;
  query: Record<string, string | string[] | undefined>;
  headers?: Record<string, string | string[] | undefined>;
}
interface ApiRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => { json: (body: unknown) => void };
}

const CACHE_TTL_MS = 30 * 60 * 1000;
const g = globalThis as unknown as { __fogSeatCache?: Map<string, { expiresAt: number; payload: any }> };
const cache = g.__fogSeatCache ?? (g.__fogSeatCache = new Map());
const gRate = globalThis as unknown as { __fogRateBuckets?: Map<string, { windowStart: number; count: number }> };
const buckets = gRate.__fogRateBuckets ?? (gRate.__fogRateBuckets = new Map());

function rateLimitOk(req: ApiReq): boolean {
  const fwd = req.headers?.['x-forwarded-for'];
  const ip = (Array.isArray(fwd) ? fwd[0] : fwd || 'unknown').split(',')[0].trim();
  const now = Date.now();
  const key = `seats:${ip}`;
  const bucket = buckets.get(key);
  if (!bucket || now - bucket.windowStart >= 60_000) {
    buckets.set(key, { windowStart: now, count: 1 });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= 20;
}

function strParam(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) || '';
}
function cleanKey(raw: string | undefined, pattern: RegExp): string {
  if (!raw) return '';
  const m = raw.match(pattern);
  return m ? m[0] : raw.trim();
}

interface SeatClass {
  classCode: string;
  status: string;
  statusText: string;
  availableCount?: number;
  waitlistCount?: number;
  fare?: number;
  confirmationProbability?: number;
}

async function fromRailRadar(train: string, from: string, to: string, date: string, cls: string, quota: string) {
  const key = cleanKey(process.env.RAILRADAR_KEY, /rg_[A-Za-z0-9_-]+/);
  if (!key) throw new Error('RailRadar key not configured');
  const q = new URLSearchParams({ source: from, destination: to, journeyDate: date, classCode: cls, quotaCode: quota });
  const res = await fetch(`https://api.railradar.in/v1/trains/${train}/seats?${q}`, {
    headers: { Authorization: `Bearer ${key}` }
  });
  const body: any = await res.json().catch(() => ({}));
  if (!res.ok || body?.success === false) {
    throw new Error(body?.message || body?.error?.message || (typeof body?.error === 'string' ? body.error : JSON.stringify(body?.error || body).slice(0, 300)) || `RailRadar seats failed (${res.status})`);
  }
  const data = body.data || body;
  const calendar: any[] = Array.isArray(data.calendar) ? data.calendar : [];
  const day = calendar.find((c) => c.date === date || c.rawDate === date) || calendar[0];
  if (!day) throw new Error('RailRadar returned no availability calendar');
  const seat: SeatClass = {
    classCode: data.classCode || cls,
    status: day.statusCode || (day.isAvailable ? 'AVAILABLE' : 'UNKNOWN'),
    statusText: day.status || day.statusCode || 'Unknown',
    availableCount: typeof day.availableSeats === 'number' ? day.availableSeats : undefined,
    waitlistCount: typeof day.waitlistNumber === 'number' ? day.waitlistNumber : undefined
  };
  return {
    provider: 'RailRadar',
    quotaRemaining: Number(res.headers.get('x-ratelimit-remaining-month')) || undefined,
    trainName: data.trainName,
    generatedAt: data.generatedAt,
    classes: [seat],
    calendar: calendar.slice(0, 14).map((c) => ({
      date: c.date || c.rawDate, status: c.status, statusCode: c.statusCode, isAvailable: Boolean(c.isAvailable)
    }))
  };
}

async function fromRailCore(train: string, from: string, to: string, date: string, cls: string, quota: string) {
  const key = cleanKey(process.env.RAILCORE_KEY, /rk_[A-Za-z0-9_]+/);
  if (!key) throw new Error('RailCore key not configured');
  const q = new URLSearchParams({ train_number: train, from, to, date, class: cls, quota });
  const res = await fetch(`https://ir.railcore.tech/v1/availability/seats?${q}`, {
    headers: { 'X-RailCore-Key': key }
  });
  const body: any = await res.json().catch(() => ({}));
  if (!res.ok || body?.success === false) {
    const msg = body?.error?.message || body?.message || `RailCore seats failed (${res.status})`;
    throw new Error(res.status === 403 ? `RailCore seat availability needs Starter plan or above. (${msg})` : msg);
  }
  const data = body.data || {};
  const classes: SeatClass[] = (Array.isArray(data.classes) ? data.classes : []).map((c: any) => ({
    classCode: c.class_code,
    status: c.status,
    statusText: c.availability_text || c.status,
    availableCount: c.available_count,
    waitlistCount: c.waitlist_count,
    fare: c.total_fare ?? c.fare,
    confirmationProbability: c.confirmation_probability?.percentage
  }));
  if (!classes.length) throw new Error('RailCore returned no classes');
  return {
    provider: 'RailCore',
    quotaRemaining: Number(res.headers.get('x-railcore-credits-remaining')) || undefined,
    trainName: undefined,
    generatedAt: data.classes?.[0]?.last_updated_at,
    classes,
    calendar: []
  };
}

export default async function handler(req: ApiReq, res: ApiRes) {
  if (!rateLimitOk(req)) {
    return res.status(429).json({ ok: false, error: 'Too many requests in a short time. Please wait a minute and try again.' });
  }
  const train = strParam(req.query.train).replace(/\D/g, '');
  const from = strParam(req.query.from).toUpperCase();
  const to = strParam(req.query.to).toUpperCase();
  const date = strParam(req.query.date);
  const cls = (strParam(req.query.class) || 'SL').toUpperCase();
  const quota = (strParam(req.query.quota) || 'GN').toUpperCase();
  if (!/^\d{4,6}$/.test(train) || !from || !to || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ ok: false, error: 'Need train, from, to and date (YYYY-MM-DD).' });
  }
  const cacheKey = `${train}|${from}|${to}|${date}|${cls}|${quota}`;
  const hit = cache.get(cacheKey);
  if (hit && hit.expiresAt > Date.now()) {
    return res.status(200).json({ ...hit.payload, cached: true });
  }
  const errors: string[] = [];
  for (const attempt of [fromRailRadar, fromRailCore]) {
    try {
      const result = await attempt(train, from, to, date, cls, quota);
      const payload = { ok: true, cached: false, fetchedAt: new Date().toISOString(), train, from, to, date, quota, ...result };
      cache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
      return res.status(200).json(payload);
    } catch (e) {
      errors.push(e instanceof Error ? e.message : String(e));
    }
  }
  return res.status(502).json({
    ok: false,
    error: 'Seat availability unavailable right now. Please check on IRCTC.',
    detail: errors.join(' · ')
  });
}
