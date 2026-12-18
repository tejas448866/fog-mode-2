import {
  AlertCategory,
  ConnectionRiskAssessment,
  Journey,
  NotificationChannel,
  NotificationPreferences,
  NotificationRecord,
  RISK_SEVERITY_ORDER,
  RiskLevel,
  TrainStatus,
} from '@fogmode/shared';

export interface AlertDecisionInput {
  userId: string;
  journey: Journey;
  assessments: ConnectionRiskAssessment[];
  previousAssessments: ConnectionRiskAssessment[];
  trainStatuses: Record<string, TrainStatus>;
  existingAlerts: NotificationRecord[];
  preferences: NotificationPreferences;
  hasAlternativeRoutes: boolean;
  nowIso?: string;
}

export interface AlertDecisionOutput {
  notificationsToEmit: NotificationRecord[];
  suppressedReasons: string[];
}

function getEnabledChannels(prefs: NotificationPreferences): NotificationChannel[] {
  const channels: NotificationChannel[] = [];
  if (prefs.inAppEnabled) channels.push('IN_APP');
  if (prefs.emailEnabled) channels.push('EMAIL');
  if (prefs.smsEnabled) channels.push('SMS');
  if (prefs.pushEnabled) channels.push('PUSH');
  return channels.length > 0 ? channels : ['IN_APP'];
}

function mapRiskToCategory(risk: RiskLevel): AlertCategory {
  switch (risk) {
    case 'RED':
      return 'CONNECTION_LIKELY_MISSED';
    case 'ORANGE':
      return 'HIGH_RISK_WARNING';
    case 'YELLOW':
      return 'CONNECTION_RISK_DETECTED';
    default:
      return 'UPDATED_JOURNEY_INFO';
  }
}

/**
 * Event-driven intelligent alert decision engine.
 * Enforces hysteresis-aware transitions, cooldown windows, duplicate suppression,
 * escalation bypass, and late-update recovery alerts.
 */
export function decideJourneyAlerts(input: AlertDecisionInput): AlertDecisionOutput {
  const nowIso = input.nowIso ?? new Date().toISOString();
  const nowMs = new Date(nowIso).getTime();
  const cooldownMs = Math.max(1, input.preferences.cooldownMinutes) * 60000;
  const channels = getEnabledChannels(input.preferences);
  const notificationsToEmit: NotificationRecord[] = [];
  const suppressedReasons: string[] = [];

  for (const curr of input.assessments) {
    const prev = input.previousAssessments.find(
      (p) => p.connectionIndex === curr.connectionIndex
    );
    const prevRisk = prev?.riskLevel ?? 'GREEN';
    const currSeverity = RISK_SEVERITY_ORDER[curr.riskLevel];
    const prevSeverity = RISK_SEVERITY_ORDER[prevRisk];
    const minAlertSeverity = RISK_SEVERITY_ORDER[input.preferences.minimumRiskAlertLevel];

    // 1. Recovery when a late train update improves risk back to GREEN
    if (prev && prevSeverity >= RISK_SEVERITY_ORDER.YELLOW && curr.riskLevel === 'GREEN') {
      const dedupeKey = `RECOVERED_${input.journey.journeyId}_${curr.connectionIndex}_${curr.estimatedArrival}`;
      const alreadySent = input.existingAlerts.some((a) => a.dedupeKey === dedupeKey);
      if (!alreadySent) {
        notificationsToEmit.push({
          notificationId: `notif_${nowMs}_${curr.connectionIndex}_rec`,
          userId: input.userId,
          journeyId: input.journey.journeyId,
          category: 'JOURNEY_RECOVERED',
          severity: 'INFO',
          title: `Connection Safe Again at ${curr.interchangeStationName}`,
          message: `Updated train status restored a +${curr.remainingBufferMinutes}m safety margin for connecting train ${curr.toTrainNumber}.`,
          channelsAttempted: channels,
          channelsDelivered: channels,
          dedupeKey,
          read: false,
          createdAt: nowIso,
          metadata: { connectionIndex: curr.connectionIndex, riskLevel: curr.riskLevel },
        });
      }
      continue;
    }

    // Ignore GREEN steady-state
    if (curr.riskLevel === 'GREEN') {
      continue;
    }

    // Respect user's minimum alert severity unless escalating to RED/ORANGE
    if (currSeverity < minAlertSeverity) {
      suppressedReasons.push(
        `Connection ${curr.connectionIndex} (${curr.riskLevel}) below user minimum threshold (${input.preferences.minimumRiskAlertLevel}).`
      );
      continue;
    }

    const category = mapRiskToCategory(curr.riskLevel);
    const isEscalation = currSeverity > prevSeverity;
    const dedupeKey = `${category}_${input.journey.journeyId}_${curr.connectionIndex}_${curr.riskLevel}`;

    // Check duplicate / cooldown
    const recentSameAlert = input.existingAlerts.find((a) => a.dedupeKey === dedupeKey);
    if (recentSameAlert && !isEscalation) {
      const ageMs = nowMs - new Date(recentSameAlert.createdAt).getTime();
      if (ageMs < cooldownMs) {
        suppressedReasons.push(
          `Suppressed duplicate ${category} for connection ${curr.connectionIndex} (cooldown active: ${Math.round(
            (cooldownMs - ageMs) / 60000
          )}m remaining).`
        );
        continue;
      }
    }

    // Check if there's an exact active alert for this exact ETA + risk level already sent
    const exactMatch = input.existingAlerts.find(
      (a) =>
        a.dedupeKey === dedupeKey &&
        a.metadata?.estimatedArrival === curr.estimatedArrival &&
        a.metadata?.connectingDeparture === curr.connectingDeparture
    );
    if (exactMatch) {
      suppressedReasons.push(
        `Prevented duplicate alert for ${curr.fromTrainNumber}->${curr.toTrainNumber} (no meaningful schedule change).`
      );
      continue;
    }

    const confidenceSuffix =
      curr.confidenceLevel === 'UNCERTAIN' || curr.isStaleData
        ? ` [Confidence: ${curr.confidenceLevel}${curr.isStaleData ? ' - stale feed' : ''}]`
        : '';

    notificationsToEmit.push({
      notificationId: `notif_${nowMs}_${curr.connectionIndex}_${curr.riskLevel}`,
      userId: input.userId,
      journeyId: input.journey.journeyId,
      category,
      severity: curr.riskLevel,
      title:
        curr.riskLevel === 'RED'
          ? `Connection Likely Missed: ${curr.toTrainNumber} at ${curr.interchangeStationCode}`
          : curr.riskLevel === 'ORANGE'
            ? `High Connection Risk: ${curr.fromTrainNumber} -> ${curr.toTrainNumber}`
            : `Connection At Risk: ${curr.interchangeStationName}`,
      message: `${curr.explanation}${confidenceSuffix}`,
      channelsAttempted: channels,
      channelsDelivered: channels,
      dedupeKey,
      read: false,
      createdAt: nowIso,
      metadata: {
        connectionIndex: curr.connectionIndex,
        riskLevel: curr.riskLevel,
        estimatedArrival: curr.estimatedArrival,
        connectingDeparture: curr.connectingDeparture,
        missProbability: curr.missProbability,
      },
    });

    // If high risk / missed and alternative routes exist, emit ALTERNATIVE_ROUTE_AVAILABLE once
    if (
      (curr.riskLevel === 'ORANGE' || curr.riskLevel === 'RED') &&
      input.hasAlternativeRoutes
    ) {
      const altDedupe = `ALT_${input.journey.journeyId}_${curr.connectionIndex}`;
      const altAlreadyNotified = input.existingAlerts.some(
        (a) =>
          a.dedupeKey === altDedupe &&
          nowMs - new Date(a.createdAt).getTime() < cooldownMs * 2
      );
      if (!altAlreadyNotified) {
        notificationsToEmit.push({
          notificationId: `notif_${nowMs}_${curr.connectionIndex}_alt`,
          userId: input.userId,
          journeyId: input.journey.journeyId,
          category: 'ALTERNATIVE_ROUTE_AVAILABLE',
          severity: 'INFO',
          title: `Recovery Routes Ready for ${input.journey.title}`,
          message: `Fog Mode found alternative connecting trains from ${curr.interchangeStationName}. Open Alternative Routes to compare arrival times and recover your journey.`,
          channelsAttempted: channels,
          channelsDelivered: channels,
          dedupeKey: altDedupe,
          read: false,
          createdAt: nowIso,
          metadata: { connectionIndex: curr.connectionIndex },
        });
      }
    }
  }

  // Emit delay-detected notification when any leg is significantly delayed (>= 10 min)
  for (const leg of input.journey.legs) {
    const status = input.trainStatuses[leg.trainNumber];
    if (status && status.delayMinutes >= 10 && status.runningState === 'DELAYED') {
      const delayDedupe = `DELAY_${input.journey.journeyId}_${leg.trainNumber}_${status.delayMinutes}`;
      const alreadySent = input.existingAlerts.some((a) => a.dedupeKey === delayDedupe);
      const anyRecentDelayForTrain = input.existingAlerts.some(
        (a) =>
          a.category === 'TRAIN_DELAY_DETECTED' &&
          a.journeyId === input.journey.journeyId &&
          a.metadata?.trainNumber === leg.trainNumber &&
          nowMs - new Date(a.createdAt).getTime() < cooldownMs
      );
      if (!alreadySent && !anyRecentDelayForTrain) {
        notificationsToEmit.push({
          notificationId: `notif_${nowMs}_delay_${leg.trainNumber}`,
          userId: input.userId,
          journeyId: input.journey.journeyId,
          category: 'TRAIN_DELAY_DETECTED',
          severity: status.delayMinutes >= 25 ? 'ORANGE' : 'YELLOW',
          title: `Delay Detected: ${leg.trainNumber} (+${status.delayMinutes}m)`,
          message: `${leg.trainName} is running ${status.delayMinutes} min behind schedule (source: ${status.dataSource}). Downstream connections have been recalculated.`,
          channelsAttempted: channels,
          channelsDelivered: channels,
          dedupeKey: delayDedupe,
          read: false,
          createdAt: nowIso,
          metadata: { trainNumber: leg.trainNumber, delayMinutes: status.delayMinutes },
        });
      }
    }
  }

  return { notificationsToEmit, suppressedReasons };
}
