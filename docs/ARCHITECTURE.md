# FOG MODE 2.0 — System Architecture

## Overview
FOG MODE 2.0 is a modular TypeScript monorepo implementing an AI-powered railway connection protection and journey recovery platform.

## Workspace Packages
- `packages/shared` (`@fogmode/shared`): Domain types, Zod validation schemas, constants, walking/crowd parameters.
- `packages/core` (`@fogmode/core`):
  - `transfer-engine`: Platform-to-platform walking, complexity, lift/stair accessibility, crowd buffer, and manual override calculation.
  - `risk-engine`: Modular `RiskPredictor` (`RuleBasedRiskPredictor` default, ML-ready interface), delay propagation, multi-connection cascade tracking, hysteresis, uncertainty & staleness degradation.
  - `alert-decision-engine`: Cooldowns, duplicate suppression, severity escalation bypass, and late-update recovery detection.
  - `route-engine`: Modular `RouteDataProvider` (`DemoRouteDataProvider` + `SmartRouteFinder`) ranking alternatives by arrival, wait, transfers, buffer, and accessibility.
  - `notification-engine`: `NotificationDispatcher` supporting In-App, Push, and AWS SNS (Email/SMS) with local simulation receipts.
  - `ai-assistant`: `TravelAssistantService` integrating Amazon Bedrock (`ConverseCommand`) with deterministic context-aware fallback.
  - `providers`: `TrainDataProvider` (`DemoTrainDataProvider` + `LiveRailApiProvider`).
- `packages/db` (`@fogmode/db`): Unified `FogModeRepository` backed by `DynamoDbRepository` (single-table PK/SK + GSI1, zero scans) or `LocalFileRepository`.
- `packages/backend` (`@fogmode/backend`): Express REST API, JWT auth, SSE real-time stream, periodic monitoring scheduler, and Swagger/OpenAPI 3.0 docs (`/api/docs`).
- `packages/frontend` (`@fogmode/frontend`): React 18 + Tailwind CSS command center with Offline Fog Mode (`localStorage` snapshot cache + reconnect sync) and interactive Demo Control Drawer.
- `packages/aws-infra` (`@fogmode/aws-infra`): AWS SAM template (`template.yaml`), `samconfig.toml` (`dev`, `demo`, `prod`), and Lambda handlers (`apiHandler`, `scheduledMonitorHandler`, `riskWorkerHandler`).
