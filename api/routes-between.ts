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

interface CachedEntry {
  expiresAt: number;
  payload: any;
}

interface Quota {
  remaining?: number;
  limit?: number;
}

interface ProviderResult {
  routes: any[];
  quota: Quota;
  provider: string;
}

const CACHE_TTL_MS = 30 * 60 * 1000;
const g = globalThis as unknown as { __fogRoutesCache?: Map<string, CachedEntry> };
const routesCache = g.__fogRoutesCache ?? (g.__fogRoutesCache = new Map());

function strParam(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return val[0] ?? '';
  return val ?? '';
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

function parseClockToIso(clock: string | undefined, baseDate: string, addDayOffset = 0): string {
  if (!clock || !/^\d{1,2}:\d{2}$/.test(clock.trim())) {
    return new Date(Date.now() + 120 * 60_000).toISOString();
  }
  const [hh, mm] = clock.trim().split(':').map(Number);
  const d = new Date(`${baseDate}T00:00:00+05:30`);
  if (Number.isNaN(d.getTime())) return new Date(Date.now() + 120 * 60_000).toISOString();
  d.setUTCMinutes(d.getUTCMinutes() + addDayOffset * 1440 + hh * 60 + mm);
  return d.toISOString();
}

function toRoute(opts: {
  idx: number;
  now: number;
  from: string;
  to: string;
  date: string;
  trainNumber: string;
  trainName: string;
  trainType?: string;
  fromCode: string;
  fromName: string;
  toCode: string;
  toName: string;
  departureClock: string;
  durationMinutes: number;
  provider: string;
}) {
  const depIso = parseClockToIso(opts.departureClock, opts.date, 0);
  const depMs = new Date(depIso).getTime();
  const arrIso = new Date(depMs + opts.durationMinutes * 60_000).toISOString();
  return {
    routeId: `live_alt_${opts.from}_${opts.to}_${opts.trainNumber || opts.idx}`,
    isRecommended: opts.idx === 0,
    recommendationScore: Math.max(70, 96 - opts.idx * 5),
    recommendationReason: `${opts.provider} match (${opts.trainType || 'Express'}): ${opts.trainName} (${opts.departureClock} departure, duration ${Math.floor(
      opts.durationMinutes / 60
    )}h ${opts.durationMinutes % 60}m).`,
    departureTime: depIso,
    expectedArrival: arrIso,
    totalDurationMinutes: opts.durationMinutes,
    additionalWaitMinutes: Math.max(10, Math.round((depMs - opts.now) / 60_000)),
    transferCount: 0,
    interchangeStations: [],
    dataSource: 'LIVE',
    accessibilityCompliant: true,
    legs: [
      {
        legId: `live_leg_${opts.trainNumber}_${opts.idx}`,
        sequence: 0,
        trainNumber: opts.trainNumber,
        trainName: opts.trainName,
        originStationCode: opts.fromCode.toUpperCase(),
        originStationName: opts.fromName,
        destinationStationCode: opts.toCode.toUpperCase(),
        destinationStationName: opts.toName,
        scheduledDeparture: depIso,
        scheduledArrival: arrIso,
        departurePlatform: 'TBD',
        arrivalPlatform: 'TBD'
      }
    ]
  };
}


/** Tolerate a key pasted with surrounding text/spaces in the env var. */
function cleanKey(value: string | undefined, pattern: RegExp): string | undefined {
  if (!value) return undefined;
  const match = value.match(pattern);
  return match ? match[0] : value.trim().replace(/\s+/g, '');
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

/* ---------------- RailRadar (primary for routes) ---------------- */

async function fromRailRadar(
  from: string,
  to: string,
  date: string,
  now: number
): Promise<ProviderResult> {
  const key = cleanKey(process.env.RAILRADAR_KEY, /rg_[A-Za-z0-9_-]+/);
  if (!key) throw new Error('RailRadar: RAILRADAR_KEY is not configured');
  const { res, body } = await fetchJson(
    `https://api.railradar.in/v1/trains/between/${encodeURIComponent(from)}/${encodeURIComponent(
      to
    )}?date=${encodeURIComponent(date)}`,
    { Authorization: `Bearer ${key}` }
  );
  const quota: Quota = {
    remaining: headerNum(res.headers, 'x-ratelimit-remaining-month'),
    limit: headerNum(res.headers, 'x-ratelimit-limit-month') ?? 500
  };
  if (!res.ok || !body?.success || !body?.data) {
    throw providerError('RailRadar', res.status, body);
  }
  const trains: any[] = Array.isArray(body.data.trains) ? body.data.trains : [];
  const routes = trains.slice(0, 6).map((item: any, idx: number) =>
    toRoute({
      idx,
      now,
      from,
      to,
      date,
      trainNumber: String(item.train?.number || ''),
      trainName: String(item.train?.name || 'Indian Railways Express'),
      trainType: item.train?.type,
      fromCode: String(item.from?.code || from),
      fromName: String(item.from?.name || from),
      toCode: String(item.to?.code || to),
      toName: String(item.to?.name || to),
      departureClock: String(item.from?.departure || '09:00'),
      durationMinutes: num(item.duration) ?? 240,
      provider: 'RailRadar'
    })
  );
  return { provider: 'RailRadar', quota, routes };
}

/* ---------------- RailCore (fallback for routes) ---------------- */

async function fromRailCore(
  from: string,
  to: string,
  date: string,
  now: number
): Promise<ProviderResult> {
  const key = cleanKey(process.env.RAILCORE_KEY, /rk_[A-Za-z0-9_]+/);
  if (!key) throw new Error('RailCore: RAILCORE_KEY is not configured');
  const { res, body } = await fetchJson(
    `https://ir.railcore.tech/v1/routes/trains?from=${encodeURIComponent(
      from
    )}&to=${encodeURIComponent(to)}&date=${encodeURIComponent(date)}&match=station&trains=reserved`,
    { 'X-RailCore-Key': key }
  );
  const quota: Quota = {
    remaining: headerNum(res.headers, 'x-railcore-credits-remaining'),
    limit: 500
  };
  if (!res.ok || !body?.success || !body?.data) {
    throw providerError('RailCore', res.status, body);
  }
  const trains: any[] = Array.isArray(body.data.trains) ? body.data.trains : [];
  const routes = trains.slice(0, 6).map((item: any, idx: number) =>
    toRoute({
      idx,
      now,
      from,
      to,
      date,
      trainNumber: String(item.train_number || ''),
      trainName: String(item.extended_train_name || item.train_name || 'Indian Railways Express'),
      trainType: item.train_type,
      fromCode: String(item.from_station_code || from),
      fromName: String(item.from_station_name || from),
      toCode: String(item.to_station_code || to),
      toName: String(item.to_station_name || to),
      departureClock: String(item.departure_time || '09:00'),
      durationMinutes: num(item.duration_minutes) ?? 240,
      provider: 'RailCore'
    })
  );
  return { provider: 'RailCore', quota, routes };
}

/* ---------------- Handler ---------------- */

export default async function handler(req: ApiReq, res: ApiRes) {
  if (req.method && req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  if (!rateLimitOk(req, 'routes-between')) {
    return res.status(429).json({ ok: false, error: RATE_LIMIT_MESSAGE });
  }

  const from = strParam(req.query.from).trim().toUpperCase();
  const to = strParam(req.query.to).trim().toUpperCase();
  const dateOfJourney =
    strParam(req.query.date).trim() || new Date().toISOString().slice(0, 10);
  const force = strParam(req.query.force) === '1';
  const only = strParam(req.query.provider).trim().toLowerCase();

  if (!from || !to) {
    return res.status(400).json({ ok: false, error: 'Both `from` and `to` station codes are required.' });
  }

  if (!process.env.RAILCORE_KEY && !process.env.RAILRADAR_KEY) {
    return res.status(503).json({
      ok: false,
      error: 'Live train keys are not configured in Vercel environment variables yet.'
    });
  }

  const cacheKey = `${from}_${to}_${dateOfJourney}`;
  const now = Date.now();
  const cached = routesCache.get(cacheKey);
  if (!force && !only && cached && cached.expiresAt > now) {
    res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=1200');
    return res.status(200).json({ ...cached.payload, cached: true });
  }

  const providers =
    only === 'railcore'
      ? [fromRailCore]
      : only === 'railradar'
        ? [fromRailRadar]
        : [fromRailRadar, fromRailCore];
  const errors: string[] = [];
  for (const provider of providers) {
    try {
      const result = await provider(from, to, dateOfJourney, now);
      const payload = {
        ok: true,
        cached: false,
        fetchedAt: new Date(now).toISOString(),
        quota: result.quota,
        provider: result.provider,
        routes: result.routes
      };
      routesCache.set(cacheKey, { expiresAt: now + CACHE_TTL_MS, payload });
      res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=1200');
      return res.status(200).json(payload);
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  if (cached) {
    return res.status(200).json({ ...cached.payload, cached: true, stale: true });
  }

  return res.status(502).json({
    ok: false,
    error: `Trains between stations unavailable right now (${errors.join('; ')}). Please try again in a few minutes.`
  });
}
