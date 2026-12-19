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
