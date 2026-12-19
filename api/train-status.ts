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
  train: any;
  quota: Quota;
  provider: string;
}

// Live status is cached for 15 minutes per train + start day, so repeat
// checks of the same train do not each spend a provider request.
const CACHE_TTL_MS = 15 * 60 * 1000;
const g = globalThis as unknown as { __fogTrainCache?: Map<string, CachedEntry> };
const trainCache = g.__fogTrainCache ?? (g.__fogTrainCache = new Map());
const gInFlight = globalThis as unknown as {
  __fogTrainInFlight?: Map<string, Promise<any>>;
};
const inFlight = gInFlight.__fogTrainInFlight ?? (gInFlight.__fogTrainInFlight = new Map());

function strParam(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return val[0] ?? '';
  return val ?? '';
}

/** Today's date in IST (YYYY-MM-DD), shifted back by startDay days. */
function istDateMinusDays(startDay: number): string {
  const istNow = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  istNow.setUTCDate(istNow.getUTCDate() - startDay);
  return istNow.toISOString().slice(0, 10);
}

/** "2026-12-19T07:50:00+05:30" or "07:50" -> "07:50". Empty when absent. */
function clockOf(value: unknown): string {
  if (typeof value !== 'string' || !value) return '';
  const iso = value.match(/T(\d{2}):(\d{2})/);
  if (iso) return `${iso[1]}:${iso[2]}`;
  const plain = value.match(/^(\d{1,2}):(\d{2})/);
  if (plain) return `${plain[1].padStart(2, '0')}:${plain[2]}`;
  return '';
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

/* ---------------- RailCore (primary) ---------------- */

async function fromRailCore(trainNo: string, startDay: number): Promise<ProviderResult> {
  const key = cleanKey(process.env.RAILCORE_KEY, /rk_[A-Za-z0-9_]+/);
  if (!key) throw new Error('RailCore: RAILCORE_KEY is not configured');
  const date = istDateMinusDays(startDay);
  const { res, body } = await fetchJson(
    `https://ir.railcore.tech/v1/trains/${encodeURIComponent(trainNo)}/live?date=${date}`,
    { 'X-RailCore-Key': key }
  );
  const quota: Quota = {
    remaining: headerNum(res.headers, 'x-railcore-credits-remaining'),
    limit: 500
  };
  if (!res.ok || !body?.success || !body?.data) {
    throw providerError('RailCore', res.status, body);
  }
  const d = body.data;
  const stations: any[] = Array.isArray(d.stations) ? d.stations : [];
  const stops = stations
    .filter((s) => s.is_stopping !== false && s.station_code)
    .map((s) => {
      const code = String(s.station_code).toUpperCase();
      const isCurrent = code === String(d.current_station_code || '').toUpperCase();
      return {
        stationCode: code,
        stationName: String(s.station_name || code),
        sta: clockOf(s.scheduled_arrival || s.scheduled_departure),
        std: clockOf(s.scheduled_departure || s.scheduled_arrival),
        eta: clockOf(s.eta || s.etd),
        etd: clockOf(s.etd || s.eta),
        delayMinutes: num(s.delay_arrival_minutes ?? s.delay_departure_minutes) ?? num(d.delay_minutes) ?? 0,
        departureDelayMinutes:
          num(s.delay_departure_minutes ?? s.delay_arrival_minutes) ?? num(d.delay_minutes) ?? 0,
        day: Math.max(0, (num(s.day) ?? 1) - 1),
        platform: s.platform_number ? String(s.platform_number) : undefined,
        lat: num(s.latitude),
        lng: num(s.longitude),
        passed: Boolean(s.has_departed) && !isCurrent,
        current: isCurrent || undefined
      };
    });
  const destinationStop = stops[stops.length - 1];
  const currentStop = stops.find((s) => s.current);
  return {
    provider: 'RailCore',
    quota,
    train: {
      trainNumber: String(d.train_number || trainNo),
      trainName: String(d.train_name || ''),
      trainStartDate: d.journey_date || d.start_date || date,
      sourceStationCode: String(d.source_station_code || stops[0]?.stationCode || '').toUpperCase(),
      destinationStationCode: String(
        d.destination_station_code || destinationStop?.stationCode || ''
      ).toUpperCase(),
      delayMinutes: num(d.delay_minutes) ?? 0,
      currentStationCode: d.current_station_code
        ? String(d.current_station_code).toUpperCase()
        : undefined,
      currentStationName: d.current_station_name || currentStop?.stationName,
      platform: currentStop?.platform,
      eta: currentStop?.eta || undefined,
      etd: currentStop?.etd || undefined,
      curStnSta: currentStop?.sta || undefined,
      curStnStd: currentStop?.std || undefined,
      statusAsOf: d.status_text || undefined,
      updateTime: d.last_reported_at || undefined,
      dataFrom: 'RailCore live',
      advisoryMessage:
        d.cancellation && d.cancellation.status !== 'NOT_CANCELLED'
          ? d.cancellation.message
          : undefined,
      atDestination: Boolean(
        destinationStop &&
          stations.some(
            (s) =>
              String(s.station_code).toUpperCase() === destinationStop.stationCode &&
              s.has_arrived
          )
      ),
      lat: num(d.latitude),
      lng: num(d.longitude),
      stops
    }
  };
}

/* ---------------- RailRadar (fallback) ---------------- */

async function fromRailRadar(trainNo: string, startDay: number): Promise<ProviderResult> {
  const key = cleanKey(process.env.RAILRADAR_KEY, /rg_[A-Za-z0-9_-]+/);
  if (!key) throw new Error('RailRadar: RAILRADAR_KEY is not configured');
  const date = istDateMinusDays(startDay);
  const { res, body } = await fetchJson(
    `https://api.railradar.in/v1/trains/${encodeURIComponent(trainNo)}/live?date=${date}`,
    { Authorization: `Bearer ${key}` }
  );
  const quota: Quota = {
    remaining: headerNum(res.headers, 'x-ratelimit-remaining-month'),
    limit: headerNum(res.headers, 'x-ratelimit-limit-month') ?? 500
  };
  if (!res.ok || !body?.success || !body?.data) {
    throw providerError('RailRadar', res.status, body);
  }
  const d = body.data;
  const route: any[] = Array.isArray(d.route) ? d.route : [];
  const currentCode = String(d.currentLocation?.stationCode || '').toUpperCase();
  const stops = route
    .filter((s) => s.isHalt !== false && s.stationCode)
    .map((s) => {
      const code = String(s.stationCode).toUpperCase();
      const isCurrent = code === currentCode;
      const status = String(s.status || '').toLowerCase();
      return {
        stationCode: code,
        stationName: String(s.stationName || code),
        sta: clockOf(s.scheduledArrival || s.scheduledDeparture),
        std: clockOf(s.scheduledDeparture || s.scheduledArrival),
        eta: clockOf(s.expectedArrival || s.actualArrival || s.eta || s.expectedDeparture || s.actualDeparture),
        etd: clockOf(s.expectedDeparture || s.actualDeparture || s.etd || s.expectedArrival || s.actualArrival),
        delayMinutes:
          num(s.delayArrival ?? s.delayMinutes ?? s.delayDeparture) ?? num(d.delayMinutes) ?? 0,
        departureDelayMinutes:
          num(s.delayDeparture ?? s.delayMinutes ?? s.delayArrival) ?? num(d.delayMinutes) ?? 0,
        day: Math.max(0, (num(s.arrivalDay ?? s.departureDay) ?? 1) - 1),
        platform: s.platform ? String(s.platform) : undefined,
        lat: num(s.lat ?? s.latitude),
        lng: num(s.lng ?? s.longitude),
        passed:
          !isCurrent &&
          (status === 'departed' || status === 'arrived' || status === 'completed' || Boolean(s.actualDeparture)),
        current: isCurrent || undefined
      };
    });
  const currentStop = stops.find((s) => s.current);
  const status = String(d.status || '').toLowerCase();
  return {
    provider: 'RailRadar',
    quota,
    train: {
      trainNumber: String(d.trainNumber || d.train?.number || trainNo),
      trainName: String(d.trainName || d.train?.name || ''),
      trainStartDate: d.startDate || date,
      sourceStationCode: String(d.train?.source?.code || stops[0]?.stationCode || '').toUpperCase(),
      destinationStationCode: String(
        d.train?.destination?.code || stops[stops.length - 1]?.stationCode || ''
      ).toUpperCase(),
      delayMinutes: num(d.delayMinutes ?? d.currentLocation?.delayMinutes) ?? 0,
      currentStationCode: currentCode || undefined,
      currentStationName: d.currentLocation?.stationName || currentStop?.stationName,
      platform: currentStop?.platform,
      eta: currentStop?.eta || undefined,
      etd: currentStop?.etd || undefined,
      curStnSta: currentStop?.sta || undefined,
      curStnStd: currentStop?.std || undefined,
      statusAsOf: d.isLive === false ? 'Timetable only (no live GPS report yet)' : undefined,
      updateTime: d.lastUpdatedAt || undefined,
      dataFrom: 'RailRadar live',
      atDestination: status === 'arrived' || status === 'completed',
      stops
    }
  };
}

/* ---------------- Handler ---------------- */

export default async function handler(req: ApiReq, res: ApiRes) {
  if (req.method && req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  if (!rateLimitOk(req, 'train-status')) {
    return res.status(429).json({ ok: false, error: RATE_LIMIT_MESSAGE });
  }

  const trainNo = strParam(req.query.trainNo).trim();
  const startDayRaw = Number(strParam(req.query.startDay).trim() || '0');
  const startDay = Number.isFinite(startDayRaw)
    ? Math.min(3, Math.max(0, Math.trunc(startDayRaw)))
    : 0;
  const force = strParam(req.query.force) === '1';
  const only = strParam(req.query.provider).trim().toLowerCase();

  if (!/^\d{4,5}$/.test(trainNo)) {
    return res.status(400).json({ ok: false, error: 'Valid 4- or 5-digit trainNo is required.' });
  }

  if (!process.env.RAILCORE_KEY && !process.env.RAILRADAR_KEY) {
    return res.status(503).json({
      ok: false,
      error: 'Live train keys are not configured in Vercel environment variables yet.'
    });
  }

  const cacheKey = `${trainNo}_${startDay}`;
  const now = Date.now();
  const cached = trainCache.get(cacheKey);
  if (!force && !only && cached && cached.expiresAt > now) {
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    return res.status(200).json({ ...cached.payload, cached: true });
  }

  const providers =
    only === 'railradar'
      ? [fromRailRadar]
      : only === 'railcore'
        ? [fromRailCore]
        : [fromRailCore, fromRailRadar];

  // Dedupe concurrent identical requests so a burst spends one provider call.
  const dedupeKey = `${cacheKey}_${only || 'auto'}`;
  let pending = inFlight.get(dedupeKey);
  if (!pending) {
    pending = (async () => {
      const errors: string[] = [];
      for (const provider of providers) {
        try {
          const result = await provider(trainNo, startDay);
          if (!result.train.stops.length) {
            throw new Error(`${result.provider}: no stops returned for this train`);
          }
          const payload = {
            ok: true,
            cached: false,
            fetchedAt: new Date().toISOString(),
            quota: result.quota,
            provider: result.provider,
            train: result.train
          };
          trainCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
          return { payload };
        } catch (err) {
          errors.push(err instanceof Error ? err.message : String(err));
        }
      }
      return { errors };
    })();
    inFlight.set(dedupeKey, pending);
    void pending.finally(() => inFlight.delete(dedupeKey));
  }
  const outcome = await pending;
  if (outcome.payload) {
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    return res.status(200).json(outcome.payload);
  }
  const errors: string[] = outcome.errors || [];

  // Both providers failed: serve the last good answer rather than nothing,
  // clearly marked cached. Never invent live data.
  if (cached) {
    return res.status(200).json({ ...cached.payload, cached: true, stale: true });
  }

  return res.status(502).json({
    ok: false,
    error: `Live status unavailable right now (${errors.join('; ')}). Please try again in a few minutes.`
  });
}
