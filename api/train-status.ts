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

const CACHE_TTL_MS = 15 * 60 * 1000;
const g = globalThis as unknown as { __fogTrainCache?: Map<string, CachedEntry> };
const trainCache = g.__fogTrainCache ?? (g.__fogTrainCache = new Map());

function strParam(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return val[0] ?? '';
  return val ?? '';
}

function cleanStationName(name: string | undefined): string {
  return (name ?? '').replace(/~+$/, '').trim();
}

export default async function handler(req: ApiReq, res: ApiRes) {
  if (req.method && req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const trainNo = strParam(req.query.trainNo).trim();
  const startDayRaw = strParam(req.query.startDay).trim();
  const startDay = startDayRaw === '' ? '0' : startDayRaw;
  const force = strParam(req.query.force) === '1';

  if (!/^\d{4,5}$/.test(trainNo)) {
    return res.status(400).json({ ok: false, error: 'Valid 4- or 5-digit trainNo is required.' });
  }

  const apiKey = process.env.RAPIDAPI_KEY || process.env.RAIL_API_KEY;
  const apiHost = process.env.RAPIDAPI_HOST || 'irctc1.p.rapidapi.com';

  if (!apiKey) {
    return res.status(503).json({
      ok: false,
      error: 'RAPIDAPI_KEY is not configured in Vercel environment variables yet.'
    });
  }

  const cacheKey = `${trainNo}_${startDay}`;
  const now = Date.now();
  const cached = trainCache.get(cacheKey);
  if (!force && cached && cached.expiresAt > now) {
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    return res.status(200).json({ ...(cached.payload as object), cached: true });
  }

  try {
    const upstreamUrl = `https://${apiHost}/api/v1/liveTrainStatus?trainNo=${encodeURIComponent(
      trainNo
    )}&startDay=${encodeURIComponent(startDay)}`;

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

    if (!upstream.ok) {
      return res.status(upstream.status).json({
        ok: false,
        error: raw?.message || `Upstream RapidAPI returned HTTP ${upstream.status}`,
        quota
      });
    }

    const d = raw?.data;
    if (!raw?.status || !d || !d.train_number) {
      return res.status(502).json({
        ok: false,
        error: raw?.message || d?.new_message || 'Train status payload unavailable from IRCTC upstream.',
        quota
      });
    }

    const prevStops = Array.isArray(d.previous_stations) ? d.previous_stations : [];
    const nextStops = Array.isArray(d.upcoming_stations) ? d.upcoming_stations : [];

    const allStops = [
      ...prevStops.map((s: any) => ({
        stationCode: String(s.station_code || '').toUpperCase(),
        stationName: cleanStationName(s.station_name),
        sta: s.sta || '',
        std: s.std || '',
        eta: s.eta || '',
        etd: s.etd || '',
        delayMinutes: Number(s.arrival_delay ?? 0),
        departureDelayMinutes: Number(s.departure_delay ?? s.arrival_delay ?? 0),
        day: Number(s.day ?? s.a_day ?? 0),
        platform: s.platform_number ? String(s.platform_number) : undefined,
        lat: s.station_lat ? Number(s.station_lat) : undefined,
        lng: s.station_lng ? Number(s.station_lng) : undefined,
        passed: true
      })),
      ...(d.current_station_code
        ? [
            {
              stationCode: String(d.current_station_code).toUpperCase(),
              stationName: cleanStationName(d.current_station_name),
              sta: d.cur_stn_sta || '',
              std: d.cur_stn_std || '',
              eta: d.eta || '',
              etd: d.etd || '',
              delayMinutes: Number(d.delay ?? 0),
              departureDelayMinutes: Number(d.delay ?? 0),
              day: Number(d.a_day ?? 0),
              platform: d.platform_number ? String(d.platform_number) : undefined,
              lat: d.cur_stn_lat ? Number(d.cur_stn_lat) : undefined,
              lng: d.cur_stn_lng ? Number(d.cur_stn_lng) : undefined,
              passed: false,
              current: true
            }
          ]
        : []),
      ...nextStops.map((s: any) => ({
        stationCode: String(s.station_code || '').toUpperCase(),
        stationName: cleanStationName(s.station_name),
        sta: s.sta || '',
        std: s.std || '',
        eta: s.eta || '',
        etd: s.etd || '',
        delayMinutes: Number(s.arrival_delay ?? d.delay ?? 0),
        departureDelayMinutes: Number(s.departure_delay ?? s.arrival_delay ?? d.delay ?? 0),
        day: Number(s.day ?? s.a_day ?? 0),
        platform: s.platform_number ? String(s.platform_number) : undefined,
        lat: s.station_lat ? Number(s.station_lat) : undefined,
        lng: s.station_lng ? Number(s.station_lng) : undefined,
        passed: false
      }))
    ].filter((s) => s.stationCode);

    const payload = {
      ok: true,
      cached: false,
      fetchedAt: new Date(now).toISOString(),
      quota,
      train: {
        trainNumber: String(d.train_number),
        trainName: String(d.train_name || ''),
        trainStartDate: d.train_start_date || undefined,
        sourceStationCode: String(d.source || '').toUpperCase(),
        destinationStationCode: String(d.destination || '').toUpperCase(),
        delayMinutes: Number(d.delay ?? 0),
        currentStationCode: d.current_station_code ? String(d.current_station_code).toUpperCase() : undefined,
        currentStationName: cleanStationName(d.current_station_name),
        platform: d.platform_number ? String(d.platform_number) : undefined,
        eta: d.eta || undefined,
        etd: d.etd || undefined,
        curStnSta: d.cur_stn_sta || undefined,
        curStnStd: d.cur_stn_std || undefined,
        statusAsOf: d.status_as_of || undefined,
        statusAsOfMinutes:
          typeof d.status_as_of_min === 'number' ? d.status_as_of_min : undefined,
        updateTime: d.update_time || undefined,
        dataFrom: d.data_from || 'irctc1',
        aheadDistanceText: d.ahead_distance_text || undefined,
        advisoryMessage: d.new_message || undefined,
        atDestination: Boolean(d.at_dstn),
        lat: d.cur_stn_lat ? Number(d.cur_stn_lat) : undefined,
        lng: d.cur_stn_lng ? Number(d.cur_stn_lng) : undefined,
        stops: allStops
      }
    };

    trainCache.set(cacheKey, { expiresAt: now + CACHE_TTL_MS, payload });
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    return res.status(200).json(payload);
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to reach RapidAPI IRCTC upstream'
    });
  }
}
