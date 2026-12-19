/* Supabase via PostgREST REST (no SDK bundle). Activates only when
   VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY are set in Vercel env.
   Anon key is public by design; row-level security in supabase/schema.sql
   is what protects the data. Never put a service-role key in frontend env. */

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/$/, '');
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
export const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;
export const pushConfigured = Boolean(vapidPublicKey && supabaseConfigured);

function headers(extra: Record<string, string> = {}): Record<string, string> {
  // Legacy anon JWT keys go in both headers; new sb_publishable_ keys
  // must go ONLY in apikey (Authorization would be parsed as a JWT).
  const legacy = (SUPABASE_ANON_KEY || '').startsWith('eyJ');
  return {
    apikey: SUPABASE_ANON_KEY || '',
    ...(legacy ? { Authorization: `Bearer ${SUPABASE_ANON_KEY}` } : {}),
    'Content-Type': 'application/json',
    ...extra
  };
}

export interface SharedReportRow {
  id: string;
  station_code: string;
  train_number: string | null;
  category: string;
  message: string;
  crowd_level: string | null;
  confirmations: number;
  created_at: string;
  expires_at: string;
}

export async function fetchSharedReports(stationCode: string): Promise<SharedReportRow[]> {
  if (!supabaseConfigured) return [];
  const q = new URLSearchParams({
    station_code: `eq.${stationCode.toUpperCase()}`,
    expires_at: `gt.${new Date().toISOString()}`,
    order: 'created_at.desc',
    limit: '30',
    select: 'id,station_code,train_number,category,message,crowd_level,confirmations,created_at,expires_at'
  });
  const res = await fetch(`${SUPABASE_URL}/rest/v1/passenger_reports?${q}`, { headers: headers() });
  if (!res.ok) throw new Error(`shared reports ${res.status}`);
  return (await res.json()) as SharedReportRow[];
}

export async function postSharedReport(row: {
  station_code: string; train_number?: string; category: string;
  message: string; crowd_level?: string;
}): Promise<SharedReportRow | null> {
  if (!supabaseConfigured) return null;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/passenger_reports`, {
    method: 'POST',
    headers: headers({ Prefer: 'return=representation' }),
    body: JSON.stringify({
      station_code: row.station_code.toUpperCase(),
      train_number: row.train_number || null,
      category: row.category,
      message: row.message.slice(0, 280),
      crowd_level: row.crowd_level || null,
      expires_at: new Date(Date.now() + 2 * 3600_000).toISOString()
    })
  });
  if (!res.ok) throw new Error(`post report ${res.status}`);
  const rows = (await res.json()) as SharedReportRow[];
  return rows[0] || null;
}

export async function confirmSharedReport(id: string): Promise<void> {
  if (!supabaseConfigured) return;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/confirm_passenger_report`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ report_id: id })
  });
  if (!res.ok) throw new Error(`confirm ${res.status}`);
}

/* ---------------- Web Push subscription ---------------- */

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(b64);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

export interface WatchedJourney {
  train1Number: string;
  train2Number: string;
  interchangeCode: string;
  destinationCode?: string;
  journeyDate: string; // YYYY-MM-DD IST
  departIso?: string;
}

export type PushResult = 'subscribed' | 'denied' | 'unsupported' | 'ios-not-installed' | 'not-configured';

export function pushSupportIssue(): 'ios-not-installed' | 'unsupported' | null {
  const ua = navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = (navigator as Navigator & { standalone?: boolean }).standalone === true
    || window.matchMedia?.('(display-mode: standalone)').matches;
  if (isIos && !standalone) return 'ios-not-installed';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported';
  return null;
}

export async function subscribeToPush(journey: WatchedJourney): Promise<PushResult> {
  if (!pushConfigured) return 'not-configured';
  const issue = pushSupportIssue();
  if (issue) return issue;
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return 'denied';
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(vapidPublicKey as string) as BufferSource
  });
  const json = sub.toJSON();
  const res = await fetch(`${SUPABASE_URL}/rest/v1/push_subscriptions`, {
    method: 'POST',
    headers: headers({ Prefer: 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify({
      endpoint: json.endpoint,
      keys: json.keys,
      journey,
      expires_at: new Date(Date.now() + 48 * 3600_000).toISOString()
    })
  });
  if (!res.ok) throw new Error(`save subscription ${res.status}`);
  try { window.localStorage.setItem('fogmode_push_on', '1'); } catch { /* ignore */ }
  return 'subscribed';
}

export async function unsubscribeFromPush(): Promise<void> {
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) await sub.unsubscribe();
  } catch { /* ignore */ }
  try { window.localStorage.removeItem('fogmode_push_on'); } catch { /* ignore */ }
}
