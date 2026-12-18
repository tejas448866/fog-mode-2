# FOG MODE 2.0 — Hackathon Judge Demo Walkthrough

## 1. Launch & Sign In
- Open the frontend (`http://localhost:5173`).
- On the Landing Page, test the live interactive delay slider, then click **Launch Interactive Demo** (or sign in at `/login` using `demo@fogmode.ai` / `FogMode2026!`).

## 2. Inspect Multi-Connection Journey
- On the Dashboard, select **London → Brussels → Cologne → Frankfurt (3-Leg Express)** and click **Inspect**.
- Notice the interactive corridor SVG map, real-time platform transfer times, and `SIMULATED` telemetry badges.

## 3. Trigger Live Delay & Cascade Failure
- Click **Demo Control Panel** in the sidebar.
- Click **Trigger RED Miss** (or drag `EST9114` delay to `+32 min`).
- Observe:
  - Connection 1 (`EST9114 -> ICE315` at Brussels-Midi) turns **RED**.
  - Connection 2 (`ICE315 -> ICE523` at Cologne) flags **CASCADE IMPACTED**.
  - Notifications appear in the Notification Centre without duplicate spam.

## 4. Recover Journey in One Click
- Open **Recovery Routes** (`/routes`).
- Compare ranked alternatives (`ICE17` direct vs `THA9435 -> ICE525`), inspect the recommendation reason, and click **Adopt Recovery Route**.
- Verify the journey transitions to `RECOVERED ROUTE` and monitoring continues automatically.

## 5. Ask AI Assistant & Test Offline Fog Mode
- Open **AI Assistant** (`/assistant`) and click *"Will I miss my connecting train?"* or *"Find another route to my destination."*
- Click **Simulate Offline** in the top header to verify cached journeys remain readable with clear `OFFLINE CACHED` indicators, then click **Go Online & Sync** to watch live reconciliation resume.
