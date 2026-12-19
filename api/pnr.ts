declare const process: { env: Record<string, string | undefined> };

/**
 * Lightweight abuse guard for the public API routes.
 * Per-IP fixed-window limit in memory (per serverless instance).
 * This protects the free provider quota from casual scraping/abuse;
 * it is not a substitute for a shared store at large scale.
 */

interface GuardReq {
  headers?: Record<string, string | string[] | undefined>;
}

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 30;

const gRate = globalThis as unknown as {
  __fogRateBuckets?: Map<string, { windowStart: number; count: number }>;
};
const buckets = gRate.__fogRateBuckets ?? (gRate.__fogRateBuckets = new Map());

function clientIp(req: GuardReq): string {
  const h = req.headers || {};
  const fwd = h['x-forwarded-for'];
  const first = Array.isArray(fwd) ? fwd[0] : fwd;
  if (first) return String(first).split(',')[0].trim();
  const real = h['x-real-ip'];
  return (Array.isArray(real) ? real[0] : real) || 'unknown';
}

/** Returns true when the request may proceed. */
function rateLimitOk(req: GuardReq, scope: string): boolean {
  const now = Date.now();
  const key = `${scope}:${clientIp(req)}`;
  const bucket = buckets.get(key);
  if (!bucket || now - bucket.windowStart >= WINDOW_MS) {
    buckets.set(key, { windowStart: now, count: 1 });
    if (buckets.size > 5000) {
      for (const [k, v] of buckets) {
        if (now - v.windowStart >= WINDOW_MS) buckets.delete(k);
      }
    }
    return true;
  }
  bucket.count += 1;
  return bucket.count <= MAX_PER_WINDOW;
}

const RATE_LIMIT_MESSAGE =
  'Too many requests in a short time. Please wait a minute and try again.';


interface ApiReq {
  method?: string;
  query: Record<string, string | string[] | undefined>;
  headers?: Record<string, string | string[] | undefined>;
}

interface ApiRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => { json: (body: unknown) => void };
}

/**
 * PNR status. RailRadar first (included on its free plan), RailCore as
 * fallback (PNR is Starter+ there, so a free key gets a clear plan error).
 * Responses are normalised defensively; nothing is invented.
 */

const CACHE_TTL_MS = 10 * 60 * 1000;
const g = globalThis as unknown as {
  __fogPnrCache?: Map<string, { expiresAt: number; payload: any }>;
};
const pnrCache = g.__fogPnrCache ?? (g.__fogPnrCache = new Map());

function strParam(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return val[0] ?? '';
  return val ?? '';
}

function cleanKey(value: string | undefined, pattern: RegExp): string | undefined {
  if (!value) return undefined;
  const match = value.match(pattern);
  return match ? match[0] : value.trim().replace(/\s+/g, '');
}

function num(value: unknown): number | undefined {
  const n = Number(value);
  return value === undefined || value === null || value === '' || Number.isNaN(n)
    ? undefined
    : n;
}

function headerNum(headers: Headers, name: string): number | undefined {
  const v = headers.get(name);
  return v === null ? undefined : num(v);
}

function pick(obj: any, keys: string[]): any {
  for (const k of keys) {
    if (obj && obj[k] !== undefined && obj[k] !== null && obj[k] !== '') return obj[k];
  }
  return undefined;
}

function stationLabel(v: any): string | undefined {
  if (!v) return undefined;
  if (typeof v === 'string') return v;
  const code = pick(v, ['code', 'stationCode', 'station_code']);
  const name = pick(v, ['name', 'stationName', 'station_name']);
  if (code && name) return `${name} (${code})`;
  return code || name;
}

function normalise(d: any, pnr: string) {
  const train = d?.train || {};
  const passengersRaw =
    pick(d, ['passengers', 'passengerStatus', 'passenger_status']) || [];
  const passengers = (Array.isArray(passengersRaw) ? passengersRaw : []).map((p: any) => ({
    bookingStatus: pick(p, ['bookingStatus', 'booking_status', 'bookedStatus']),
    currentStatus: pick(p, ['currentStatus', 'current_status', 'status']),
    coach: pick(p, ['coach', 'coachId', 'coach_id', 'currentCoach']),
    berth: pick(p, ['berth', 'berthNo', 'berth_no', 'seat', 'currentBerth'])
  }));
  return {
    pnr,
    trainNumber: String(
      pick(d, ['trainNumber', 'train_number']) || pick(train, ['number', 'trainNumber']) || ''
    ),
    trainName: String(
      pick(d, ['trainName', 'train_name']) || pick(train, ['name', 'trainName']) || ''
    ),
    journeyDate: pick(d, ['journeyDate', 'journey_date', 'dateOfJourney', 'doj']),
    fromStation: stationLabel(
      pick(d, ['fromStation', 'from_station', 'boardingStation', 'source', 'from'])
    ),
    toStation: stationLabel(
      pick(d, ['toStation', 'to_station', 'destinationStation', 'destination', 'to'])
    ),
    classCode: pick(d, ['classCode', 'class_code', 'class', 'journeyClass']),
    chartStatus: pick(d, ['chartStatus', 'chart_status', 'chartPrepared', 'chart_prepared']),
    bookingStatus: pick(d, ['bookingStatus', 'booking_status']),
    currentStatus: pick(d, ['currentStatus', 'current_status', 'pnrStatus', 'pnr_status']),
    passengers
  };
}

async function fetchJson(url: string, headers: Record<string, string>) {
  const res = await fetch(url, { method: 'GET', headers });
  const body = (await res.json().catch(() => null)) as Record<string, any> | null;
  return { res, body };
}

function providerError(name: string, status: number, body: any): Error {
  const detail =
    body?.error?.message || body?.message || body?.error?.code || `HTTP ${status}`;
  return new Error(`${name}: ${detail}`);
}

async function fromRailRadar(pnr: string) {
  const key = cleanKey(process.env.RAILRADAR_KEY, /rg_[A-Za-z0-9_-]+/);
  if (!key) throw new Error('RailRadar: RAILRADAR_KEY is not configured');
  const { res, body } = await fetchJson(`https://api.railradar.in/v1/pnr/${pnr}`, {
    Authorization: `Bearer ${key}`
  });
  const quota = {
    remaining: headerNum(res.headers, 'x-ratelimit-remaining-month'),
    limit: headerNum(res.headers, 'x-ratelimit-limit-month') ?? 500
  };
  if (!res.ok || !body?.success || !body?.data) throw providerError('RailRadar', res.status, body);
  return { provider: 'RailRadar', quota, pnr: normalise(body.data, pnr) };
}

async function fromRailCore(pnr: string) {
  const key = cleanKey(process.env.RAILCORE_KEY, /rk_[A-Za-z0-9_]+/);
  if (!key) throw new Error('RailCore: RAILCORE_KEY is not configured');
  const { res, body } = await fetchJson(`https://ir.railcore.tech/v1/pnr/${pnr}`, {
    'X-RailCore-Key': key
  });
  const quota = {
    remaining: headerNum(res.headers, 'x-railcore-credits-remaining'),
    limit: 500
  };
  if (!res.ok || !body?.success || !body?.data) throw providerError('RailCore', res.status, body);
  return { provider: 'RailCore', quota, pnr: normalise(body.data, pnr) };
}

export default async function handler(req: ApiReq, res: ApiRes) {
  if (req.method && req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  if (!rateLimitOk(req, 'pnr')) {
    return res.status(429).json({ ok: false, error: RATE_LIMIT_MESSAGE });
  }
  const pnr = strParam(req.query.pnr).trim();
  if (!/^\d{10}$/.test(pnr)) {
    return res.status(400).json({ ok: false, error: 'Enter a valid 10-digit PNR number.' });
  }
  if (!process.env.RAILRADAR_KEY && !process.env.RAILCORE_KEY) {
    return res.status(503).json({
      ok: false,
      error: 'PNR keys are not configured in Vercel environment variables yet.'
    });
  }

  const now = Date.now();
  const cached = pnrCache.get(pnr);
  if (cached && cached.expiresAt > now) {
    return res.status(200).json({ ...cached.payload, cached: true });
  }

  const errors: string[] = [];
  for (const provider of [fromRailRadar, fromRailCore]) {
    try {
      const result = await provider(pnr);
      const payload = {
        ok: true,
        cached: false,
        fetchedAt: new Date(now).toISOString(),
        provider: result.provider,
        quota: result.quota,
        pnr: result.pnr
      };
      pnrCache.set(pnr, { expiresAt: now + CACHE_TTL_MS, payload });
      res.setHeader('Cache-Control', 'private, max-age=300');
      return res.status(200).json(payload);
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  return res.status(502).json({
    ok: false,
    error: `PNR status unavailable right now (${errors.join('; ')}). Please confirm on IRCTC / RailMadad 139.`
  });
}
