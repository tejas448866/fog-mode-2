declare const process: { env: Record<string, string | undefined> };

/**
 * Background push checker. Called by Vercel Cron (see vercel.json).
 * Activates only when Supabase + VAPID env vars are configured:
 *   SUPABASE_URL (or VITE_SUPABASE_URL), SUPABASE_SERVICE_ROLE_KEY,
 *   VAPID_PUBLIC_KEY (or VITE_VAPID_PUBLIC_KEY), VAPID_PRIVATE_KEY,
 *   VAPID_SUBJECT (mailto:you@example.com), CRON_SECRET.
 * Quota care: only journeys in their travel window, grouped by train,
 * train status via the cached /api/train-status, dedupe by last_notified_key.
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

interface Subscription {
  id: string;
  endpoint: string;
  keys: { p256dh: string; auth: string };
  journey: {
    train1Number?: string; train2Number?: string; interchangeCode?: string;
    journeyDate?: string; departIso?: string;
  };
  last_notified_key: string | null;
  expires_at: string;
}

function istToday(): string {
  return new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
}

export default async function handler(req: ApiReq, res: ApiRes) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers?.authorization;
  const authStr = Array.isArray(auth) ? auth[0] : auth;
  if (secret && authStr !== `Bearer ${secret}`) {
    return res.status(401).json({ ok: false, error: 'Unauthorized' });
  }

  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const vapidPublic = process.env.VAPID_PUBLIC_KEY || process.env.VITE_VAPID_PUBLIC_KEY;
  const vapidPrivate = process.env.VAPID_PRIVATE_KEY;
  const vapidSubject = process.env.VAPID_SUBJECT || 'mailto:admin@fog-mode-2-rail.vercel.app';

  if (!supabaseUrl || !serviceKey || !vapidPublic || !vapidPrivate) {
    return res.status(200).json({
      ok: true,
      configured: false,
      message: 'Push not configured yet — set Supabase + VAPID env vars (see README).'
    });
  }

  const sbHeaders: Record<string, string> = {
    apikey: serviceKey,
    'Content-Type': 'application/json',
    // New sb_secret_ keys: apikey header only. Legacy service_role JWT: both.
    ...(serviceKey.startsWith('eyJ') ? { Authorization: `Bearer ${serviceKey}` } : {})
  };

  const listRes = await fetch(
    `${supabaseUrl}/rest/v1/push_subscriptions?expires_at=gt.${encodeURIComponent(new Date().toISOString())}&order=created_at.asc&limit=50`,
    { headers: sbHeaders }
  );
  if (!listRes.ok) {
    return res.status(502).json({ ok: false, error: `Supabase list failed (${listRes.status})` });
  }
  const subs = (await listRes.json()) as Subscription[];
  const today = istToday();
  const now = Date.now();
  const inWindow = subs.filter((s) => {
    const j = s.journey || {};
    if (!j.train1Number) return false;
    if (j.departIso) {
      const dep = new Date(j.departIso).getTime();
      return dep > now - 3 * 3600_000 && dep < now + 18 * 3600_000;
    }
    return !j.journeyDate || j.journeyDate === today;
  }).slice(0, 20);

  if (!inWindow.length) {
    return res.status(200).json({ ok: true, configured: true, checked: 0, sent: 0 });
  }

  const hostHeader = req.headers?.host;
  const host = (Array.isArray(hostHeader) ? hostHeader[0] : hostHeader) || 'fog-mode-2-rail.vercel.app';
  const origin = `https://${host}`;

  // Group by train so one cached status call serves many subscribers.
  const byTrain = new Map<string, Subscription[]>();
  for (const s of inWindow) {
    const t = String(s.journey.train1Number);
    byTrain.set(t, [...(byTrain.get(t) || []), s]);
  }

  const webpush: any = await import('web-push'); // v4 ESM named exports
  webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);

  let sent = 0;
  let checked = 0;
  for (const [train, trainSubs] of byTrain) {
    let trainInfo: any = null;
    try {
      const r = await fetch(`${origin}/api/train-status?trainNo=${encodeURIComponent(train)}&startDay=0`);
      const body = await r.json();
      if (body?.ok) trainInfo = body.train;
    } catch { /* skip this train this run */ }
    if (!trainInfo) continue;
    checked += trainSubs.length;

    const delay = Number(trainInfo.delayMinutes || 0);
    const cancelled = Boolean(trainInfo.cancelled);
    const platform = trainInfo.platform || '';
    const significant = cancelled || delay >= 20;
    if (!significant) continue;
    const notifyKey = `${train}:${cancelled ? 'cancelled' : `delay${Math.floor(delay / 15) * 15}`}:${platform}`;

    for (const sub of trainSubs) {
      if (sub.last_notified_key === notifyKey) continue; // dedupe
      const payload = JSON.stringify({
        title: cancelled ? `Train ${train} cancelled` : `Train ${train} running ${delay} min late`,
        body: cancelled
          ? `Your connection at ${sub.journey.interchangeCode || 'interchange'} needs a new plan. Open FOG MODE for alternatives.`
          : `Now near ${trainInfo.currentStationName || trainInfo.currentStationCode || '—'}. Check your connection at ${sub.journey.interchangeCode || 'interchange'}${platform ? ` · Platform ${platform}` : ''}.`,
        url: '/'
      });
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: sub.keys },
          payload,
          { TTL: 3600 }
        );
        sent += 1;
        await fetch(`${supabaseUrl}/rest/v1/push_subscriptions?id=eq.${sub.id}`, {
          method: 'PATCH',
          headers: { ...sbHeaders, Prefer: 'return=minimal' },
          body: JSON.stringify({ last_notified_key: notifyKey })
        }).catch(() => undefined);
      } catch (err: any) {
        if (err?.statusCode === 404 || err?.statusCode === 410) {
          await fetch(`${supabaseUrl}/rest/v1/push_subscriptions?id=eq.${sub.id}`, {
            method: 'DELETE',
            headers: sbHeaders
          }).catch(() => undefined);
        }
      }
    }
  }

  return res.status(200).json({ ok: true, configured: true, checked, sent });
}
