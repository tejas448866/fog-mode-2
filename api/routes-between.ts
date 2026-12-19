declare const process: { env: Record<string, string | undefined> };

interface ApiReq {
  method?: string;
  query: Record<string, string | string[] | undefined>;
}

interface ApiRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => { json: (body: unknown) => void };
}

interface CachedEntry {
  expiresAt: number;
  payload: unknown;
}

const CACHE_TTL_MS = 30 * 60 * 1000;
const g = globalThis as unknown as { __fogRoutesCache?: Map<string, CachedEntry> };
const routesCache = g.__fogRoutesCache ?? (g.__fogRoutesCache = new Map());

function strParam(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return val[0] ?? '';
  return val ?? '';
}

function normalizeStationCode(code: string): string {
  return code.trim().toUpperCase();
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

export default async function handler(req: ApiReq, res: ApiRes) {
  if (req.method && req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const from = normalizeStationCode(strParam(req.query.from));
  const to = normalizeStationCode(strParam(req.query.to));
  const dateOfJourney =
    strParam(req.query.date).trim() || new Date().toISOString().slice(0, 10);
  const force = strParam(req.query.force) === '1';

  if (!from || !to) {
    return res.status(400).json({ ok: false, error: 'Both `from` and `to` station codes are required.' });
  }

  const apiKey = process.env.RAPIDAPI_KEY || process.env.RAIL_API_KEY;
  const apiHost = process.env.RAPIDAPI_HOST || 'irctc1.p.rapidapi.com';

  if (!apiKey) {
    return res.status(503).json({
      ok: false,
      error: 'RAPIDAPI_KEY is not configured in Vercel environment variables yet.'
    });
  }

  const cacheKey = `${from}_${to}_${dateOfJourney}`;
  const now = Date.now();
  const cached = routesCache.get(cacheKey);
  if (!force && cached && cached.expiresAt > now) {
    res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=1200');
    return res.status(200).json({ ...(cached.payload as object), cached: true });
  }

  try {
    const upstreamUrl = `https://${apiHost}/api/v3/trainBetweenStations?fromStationCode=${encodeURIComponent(
      from
    )}&toStationCode=${encodeURIComponent(to)}&dateOfJourney=${encodeURIComponent(dateOfJourney)}`;

    const upstream = await fetch(upstreamUrl, {
      method: 'GET',
      headers: {
        'x-rapidapi-host': apiHost,
        'x-rapidapi-key': apiKey
      }
    });

    const quotaRemainingHeader = upstream.headers.get('x-ratelimit-basic-remaining');
    const quotaLimitHeader = upstream.headers.get('x-ratelimit-basic-limit');
    const quota = {
      remaining: quotaRemainingHeader !== null ? Number(quotaRemainingHeader) : undefined,
      limit: quotaLimitHeader !== null ? Number(quotaLimitHeader) : undefined
    };

    const raw = (await upstream.json().catch(() => null)) as Record<string, any> | null;
    if (!upstream.ok || !raw?.status) {
      return res.status(upstream.ok ? 502 : upstream.status).json({
        ok: false,
        error: raw?.message || `Upstream RapidAPI returned HTTP ${upstream.status}`,
        quota
      });
    }

    const list = Array.isArray(raw.data) ? raw.data : [];
    const routes = list.slice(0, 6).map((item: any, idx: number) => {
      const fromTime = item.from_std || item.from_sta || '09:00';
      const toTime = item.to_sta || item.to_std || '14:00';
      const durParts = String(item.duration || '05:00').split(':').map(Number);
      const durationMinutes =
        durParts.length === 2 && !Number.isNaN(durParts[0])
          ? durParts[0] * 60 + (durParts[1] || 0)
          : 240;

      const depIso = parseClockToIso(fromTime, dateOfJourney, 0);
      const depMs = new Date(depIso).getTime();
      const arrIso = new Date(depMs + durationMinutes * 60_000).toISOString();

      return {
        routeId: `irctc_alt_${from}_${to}_${item.train_number || idx}`,
        isRecommended: idx === 0,
        recommendationScore: Math.max(70, 96 - idx * 5),
        recommendationReason: `Live IRCTC RapidAPI match (${item.train_type || 'Express'}): ${
          item.train_name || item.train_number
        } (${fromTime} → ${toTime}, duration ${Math.floor(durationMinutes / 60)}h ${
          durationMinutes % 60
        }m).`,
        departureTime: depIso,
        expectedArrival: arrIso,
        totalDurationMinutes: durationMinutes,
        additionalWaitMinutes: Math.max(10, Math.round((depMs - now) / 60_000)),
        transferCount: 0,
        interchangeStations: [],
        dataSource: 'LIVE',
        accessibilityCompliant: true,
        legs: [
          {
            legId: `irctc_leg_${item.train_number}_${idx}`,
            sequence: 0,
            trainNumber: String(item.train_number || ''),
            trainName: String(item.train_name || 'Indian Railways Express'),
            originStationCode: String(item.from || from).toUpperCase(),
            originStationName: String(item.from_station_name || from),
            destinationStationCode: String(item.to || to).toUpperCase(),
            destinationStationName: String(item.to_station_name || to),
            scheduledDeparture: depIso,
            scheduledArrival: arrIso,
            departurePlatform: 'TBD',
            arrivalPlatform: 'TBD'
          }
        ]
      };
    });

    const payload = {
      ok: true,
      cached: false,
      fetchedAt: new Date(now).toISOString(),
      quota,
      routes
    };

    routesCache.set(cacheKey, { expiresAt: now + CACHE_TTL_MS, payload });
    res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=1200');
    return res.status(200).json(payload);
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to fetch trains between stations'
    });
  }
}
