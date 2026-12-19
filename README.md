# FOG MODE 2.0

AI Railway Connection Protection & Journey Recovery for Indian Railways travellers.

Live site: https://fog-mode-2-rail.vercel.app

## What it does

Enter your first train, interchange station and connecting train. FOG MODE fetches
live running status and tells you whether you will make the connection, how much
extra delay you can afford, and what to do if you cannot.

Features include:

- Live train status with RailCore primary + RailRadar automatic fallback
- Safe / Tight / Likely-missed verdict with live countdowns
- Recovery timeline and alternative trains when a connection is at risk
- P1-P4 priority watch alerts (delay, platform change, cancellation)
- Real interactive maps (Leaflet + OpenStreetMap) with live train markers
- Railway Radar, connection confidence score, walking-time and crowd-aware transfer estimates
- What-if simulator, last-safe-departure predictor, automatic recovery mode
- Voice alerts, emergency journey sharing, offline last-known journey (PWA)
- Station autocomplete, share links, saved/recent checks
- English / Hindi / Kannada for the checker flow
- PNR checker UI (requires a paid provider plan to return data)

## Run locally

```bash
npm install
npm run dev
```

Live status needs server-side API keys. Copy `.env.example` values into your
hosting provider's environment variables:

- `RAILCORE_KEY` - https://railcore.tech/developers (free tier available)
- `RAILRADAR_KEY` - https://railradar.in/developers (free tier available)

Never commit real keys. On Vercel, set both for Production and Preview.

## Deploy

This is a Vite + React + TypeScript app with Vercel serverless functions in
`api/`. Import the repository into Vercel, add the two environment variables,
and deploy. `vercel.json` handles SPA routing.

## Notes

- Estimates (confidence, crowd, walking time) are heuristics from live data and
  are labelled as estimates in the UI.
- Watch alerts work while the tab is open.
- Demo content is hidden unless `?demo=1` is added to the URL.

## Shared passenger reports (Supabase) — owner setup

Reports work on-device without this. To make them shared for all passengers:

1. Create a free project at https://supabase.com (New project, pick a region near India, e.g. Mumbai/Singapore).
2. In the project: **SQL Editor → New query**, paste the whole `supabase/schema.sql` from this repo, click **Run**.
3. **Project Settings → API**: copy the **Project URL** and the **anon / publishable key**.
4. In Vercel → fog-mode-2-rail → Settings → Environment Variables, add for **Production + Preview**:
   - `VITE_SUPABASE_URL` = Project URL
   - `VITE_SUPABASE_ANON_KEY` = anon/publishable key (public by design; row-level security protects data)
5. Redeploy. Reports then show as "Shared live reports" and sync across passengers (60s polling, 2h expiry).

## Background push notifications — owner setup

Needs Supabase above, plus VAPID keys:

1. Generate keys once: `npx web-push generate-vapid-keys` (keep the pair forever; changing them breaks existing subscriptions).
2. In Vercel env (Production + Preview) add:
   - `VITE_VAPID_PUBLIC_KEY` = public key
   - `VAPID_PRIVATE_KEY` = private key (server-only)
   - `VAPID_SUBJECT` = `mailto:your@email.com`
   - `SUPABASE_SERVICE_ROLE_KEY` = Supabase **service_role / secret** key (server-only, never in frontend)
   - `CRON_SECRET` = any long random string (Vercel Cron sends it automatically)
3. Redeploy. Users tap "Get alerts even when tab is closed" in a result to subscribe.
4. Cron: `vercel.json` runs `/api/push-check` daily at 02:00 UTC because Vercel
   **Hobby** cron is limited to once per day (more frequent schedules fail
   deployment). For 15-minute checks, upgrade to Vercel Pro and change the
   schedule to `*/15 * * * *`, or point a free external cron (e.g. cron-job.org)
   at `https://fog-mode-2-rail.vercel.app/api/push-check` with header
   `Authorization: Bearer <CRON_SECRET>`.
5. iPhone: web push works only after installing FOG MODE to the Home Screen (PWA).

## Seat availability

Recovery alternatives have a "Check seats" button (class selectable).
Verified 2026-12-19: both providers gate seats behind paid plans in practice (RailRadar: Developer+ subscription; RailCore: Starter+), despite docs suggesting otherwise. The checker activates automatically if either plan is upgraded — no code change needed.
Results are cached 30 minutes. If unavailable, the UI links to IRCTC —
availability is never invented.
