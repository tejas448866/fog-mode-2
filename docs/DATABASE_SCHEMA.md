# DynamoDB Single-Table Schema (`FogModeMainTable`)

Every access pattern uses `GetItem` or `Query` against `PK`/`SK` or `GSI1PK`/`GSI1SK`. Table scans are never used.

| Entity | `PK` | `SK` | `GSI1PK` | `GSI1SK` |
| --- | --- | --- | --- | --- |
| User Profile & Preferences | `USER#<userId>` | `PROFILE` | `EMAIL#<email>` | `USER` |
| Journey + Legs + Emergency | `USER#<userId>` | `JOURNEY#<journeyId>` | `MONITORING#<ACTIVE\|PAUSED>` | `<journeyId>` |
| Risk Assessment History | `JOURNEY#<journeyId>` | `RISK#<isoTimestamp>#<connIndex>` | — | — |
| Alternative Routes | `JOURNEY#<journeyId>` | `ALT#<routeId>` | — | — |
| Notifications / Alert History | `USER#<userId>` | `NOTIF#<isoTimestamp>#<notificationId>` | `JOURNEY#<journeyId>` | `<isoTimestamp>` |
| Station Metadata & Crowd | `STATION#<stationCode>` | `META` | `STATIONS` | `<stationCode>` |
| Train Status Cache | `TRAIN#<trainNumber>` | `STATUS` | — | — |
| Passenger Location Context | `USER#<userId>` | `LOCATION` | — | — |
| Demo Simulation Overrides | `DEMO#STATE` | `CONFIG` | — | — |
