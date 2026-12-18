import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime';
import {
  AssistantChatMessage,
  MonitoringSnapshot,
  PassengerLocationContext,
  UserPreferences,
} from '@fogmode/shared';

export interface AssistantQueryInput {
  question: string;
  snapshot?: MonitoringSnapshot;
  preferences: UserPreferences;
  location?: PassengerLocationContext;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
}

function buildContextPrompt(input: AssistantQueryInput): string {
  if (!input.snapshot) {
    return 'No active journey is currently selected. Advise the passenger to create or select a journey in Fog Mode.';
  }

  const { journey, trainStatuses, riskAssessments, alternativeRoutes } = input.snapshot;
  const legLines = journey.legs.map((l, idx) => {
    const st = trainStatuses[l.trainNumber];
    return `Leg ${idx + 1}: ${l.trainNumber} (${l.trainName}) ${l.originStationCode}->${l.destinationStationCode}, Sched Dep ${l.scheduledDeparture}, Sched Arr ${l.scheduledArrival}, Status=${st?.runningState ?? 'UNKNOWN'}, Delay=+${st?.delayMinutes ?? 0}m, Source=${st?.dataSource ?? 'UNAVAILABLE'}, LastUpdated=${st?.lastUpdatedAt ?? 'N/A'}`;
  });

  const riskLines = riskAssessments.map(
    (r) =>
      `Connection ${r.connectionIndex + 1} (${r.fromTrainNumber}->${r.toTrainNumber} at ${r.interchangeStationName}): Risk=${r.riskLevel}, MissProb=${r.missProbability}%, Available=${r.availableConnectionMinutes}m, RequiredTransfer=${r.requiredTransferMinutes}m, SafetyBuffer=${r.safetyBufferMinutes}m, RemainingMargin=${r.remainingBufferMinutes}m, Confidence=${r.confidenceLevel}, Stale=${r.isStaleData}, Explanation="${r.explanation}"`
  );

  const routeLines = alternativeRoutes.map(
    (alt) =>
      `Alt Route (${alt.isRecommended ? 'RECOMMENDED' : 'Option'}): ${alt.legs
        .map((l) => `${l.trainNumber} (${l.originStationCode}->${l.destinationStationCode})`)
        .join(' + ')}, Arrives=${alt.expectedArrival}, Duration=${alt.totalDurationMinutes}m, Wait=${alt.additionalWaitMinutes}m, Transfers=${alt.transferCount}, Reason="${alt.recommendationReason}"`
  );

  return [
    `Journey: ${journey.title} (Status: ${journey.status}, Overall Risk: ${journey.overallRiskLevel})`,
    ...legLines,
    ...riskLines,
    ...(routeLines.length > 0 ? routeLines : ['Alternative Routes: None computed or none available.']),
    `Passenger Walking Speed: ${input.preferences.walkingSpeed}, Safety Buffer: ${input.preferences.safetyBufferMinutes}m, Emergency Mode: elderly=${input.preferences.emergencyRequirements.elderlyPassenger}, children=${input.preferences.emergencyRequirements.travelingWithChildren}, accessibility=${input.preferences.emergencyRequirements.accessibilityRequired}`,
  ].join('\n');
}

export class TravelAssistantService {
  private bedrockClient: BedrockRuntimeClient | null = null;

  constructor(
    private readonly config: {
      awsRegion?: string;
      bedrockModelId?: string;
      providerMode?: 'auto' | 'bedrock' | 'fallback';
    } = {}
  ) {
    if (
      config.providerMode !== 'fallback' &&
      config.bedrockModelId &&
      process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_SECRET_ACCESS_KEY
    ) {
      this.bedrockClient = new BedrockRuntimeClient({ region: config.awsRegion ?? 'us-east-1' });
    }
  }

  async respond(input: AssistantQueryInput): Promise<AssistantChatMessage> {
    const nowIso = new Date().toISOString();
    const id = `msg_${Date.now()}`;

    if (this.bedrockClient && this.config.bedrockModelId && this.config.providerMode !== 'fallback') {
      try {
        const systemContext =
          `You are Fog Mode 2.0 AI Travel Assistant. Answer concisely, empathetically, and accurately using ONLY the verified telemetry below. Never invent train statuses, delays, or availability. Distinguish SIMULATED/CACHED/UNAVAILABLE data transparently.\n\n` +
          buildContextPrompt(input);

        const command = new ConverseCommand({
          modelId: this.config.bedrockModelId,
          system: [{ text: systemContext }],
          messages: [
            ...(input.history ?? []).slice(-6).map((m) => ({
              role: m.role,
              content: [{ text: m.content }],
            })),
            { role: 'user', content: [{ text: input.question }] },
          ],
          inferenceConfig: { maxTokens: 450, temperature: 0.2 },
        });

        const res = await this.bedrockClient.send(command);
        const text = res.output?.message?.content?.[0]?.text;
        if (text) {
          return {
            id,
            role: 'assistant',
            content: text,
            timestamp: nowIso,
            providerUsed: 'BEDROCK',
            referencedJourneyId: input.snapshot?.journey.journeyId,
          };
        }
      } catch {
        // Gracefully fall through to deterministic fallback assistant
      }
    }

    return this.deterministicFallback(id, nowIso, input);
  }

  private deterministicFallback(
    id: string,
    nowIso: string,
    input: AssistantQueryInput
  ): AssistantChatMessage {
    const q = input.question.toLowerCase();
    const snap = input.snapshot;

    if (!snap) {
      return {
        id,
        role: 'assistant',
        content:
          'I do not see an active monitored journey selected right now. Create or select a multi-train journey from the Dashboard so I can evaluate your live connection buffers, platform transfer times, and recovery options.',
        timestamp: nowIso,
        providerUsed: 'DETERMINISTIC_FALLBACK',
        suggestedActions: [{ label: 'Create Journey', route: '/journeys/new' }],
      };
    }

    const risks = snap.riskAssessments;
    const worstRisk = risks[0]
      ? [...risks].sort((a, b) => b.missProbability - a.missProbability)[0]
      : undefined;
    const bestAlt = snap.alternativeRoutes.find((r) => r.isRecommended) ?? snap.alternativeRoutes[0];
    const staleAny = risks.some((r) => r.isStaleData || r.isApiUnavailable);

    const suggestedActions: Array<{ label: string; route: string }> = [
      { label: 'View Live Monitor', route: `/journeys/${snap.journey.journeyId}` },
    ];
    if (snap.alternativeRoutes.length > 0) {
      suggestedActions.push({ label: 'Compare Alternative Routes', route: '/routes' });
    }

    // Query: "What happens if my next train gets delayed?"
    if (q.includes('next train') && (q.includes('delay') || q.includes('late'))) {
      if (!worstRisk) {
        return {
          id,
          role: 'assistant',
          content: 'Your journey currently has no remaining interchanges to evaluate.',
          timestamp: nowIso,
          providerUsed: 'DETERMINISTIC_FALLBACK',
        };
      }
      const nextTrain = snap.trainStatuses[worstRisk.toTrainNumber];
      return {
        id,
        role: 'assistant',
        content: `If connecting train ${worstRisk.toTrainNumber} (${nextTrain?.trainName ?? ''}) gets delayed, it actually increases your available transfer window at ${worstRisk.interchangeStationName} (currently ${worstRisk.availableConnectionMinutes}m available). However, if you have downstream legs after ${worstRisk.toTrainNumber}, any delay on ${worstRisk.toTrainNumber} will propagate downstream and Fog Mode's multi-connection engine will automatically recalculate every subsequent transfer.`,
        timestamp: nowIso,
        providerUsed: 'DETERMINISTIC_FALLBACK',
        referencedJourneyId: snap.journey.journeyId,
        suggestedActions,
      };
    }

    // Query: "Find another route" / "alternative"
    if (q.includes('route') || q.includes('alternative') || q.includes('recover') || q.includes('other train')) {
      if (snap.alternativeRoutes.length === 0) {
        return {
          id,
          role: 'assistant',
          content: `Currently no alternative routes are flagged or available for "${snap.journey.title}". ${
            worstRisk?.riskLevel === 'GREEN'
              ? 'Your existing connection is still GREEN (safe), so switching is unnecessary.'
              : 'Please check the Alternative Routes page or contact station railway assistance for manual rebooking.'
          }`,
          timestamp: nowIso,
          providerUsed: 'DETERMINISTIC_FALLBACK',
          referencedJourneyId: snap.journey.journeyId,
          suggestedActions,
        };
      }
      return {
        id,
        role: 'assistant',
        content: `I found ${snap.alternativeRoutes.length} recovery option(s) (labelled ${bestAlt.dataSource}). Top recommendation: take ${bestAlt.legs
          .map((l) => `${l.trainNumber} (${l.trainName})`)
          .join(' -> ')}, arriving at ${new Date(bestAlt.expectedArrival).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })} (${bestAlt.transferCount} transfer(s), +${bestAlt.additionalWaitMinutes}m wait). ${bestAlt.recommendationReason}`,
        timestamp: nowIso,
        providerUsed: 'DETERMINISTIC_FALLBACK',
        referencedJourneyId: snap.journey.journeyId,
        suggestedActions,
      };
    }

    // Query: "How much transfer time do I have?"
    if (q.includes('transfer time') || q.includes('how much time') || q.includes('buffer') || q.includes('walk')) {
      if (!worstRisk) {
        return {
          id,
          role: 'assistant',
          content: 'No connection leg found on this journey.',
          timestamp: nowIso,
          providerUsed: 'DETERMINISTIC_FALLBACK',
        };
      }
      return {
        id,
        role: 'assistant',
        content: `At ${worstRisk.interchangeStationName} (${worstRisk.interchangeStationCode}), you currently have ${worstRisk.availableConnectionMinutes} min between trains. Fog Mode estimates ${worstRisk.requiredTransferMinutes} min to walk/transfer between platforms plus a ${worstRisk.safetyBufferMinutes} min safety buffer, leaving a net margin of ${worstRisk.remainingBufferMinutes >= 0 ? `+${worstRisk.remainingBufferMinutes}` : worstRisk.remainingBufferMinutes} min.`,
        timestamp: nowIso,
        providerUsed: 'DETERMINISTIC_FALLBACK',
        referencedJourneyId: snap.journey.journeyId,
        suggestedActions: [{ label: 'Inspect Risk Breakdown', route: '/risk-analysis' }, ...suggestedActions],
      };
    }

    // Default / "Will I miss my connecting train?" / "Is my journey safe?" / "What should I do?"
    if (!worstRisk) {
      return {
        id,
        role: 'assistant',
        content: `Journey "${snap.journey.title}" is active with overall status ${snap.journey.overallRiskLevel}.`,
        timestamp: nowIso,
        providerUsed: 'DETERMINISTIC_FALLBACK',
        referencedJourneyId: snap.journey.journeyId,
      };
    }

    const dataWarning = staleAny
      ? ' Caution: one or more train telemetry feeds are stale or unavailable, so confidence is reduced—please verify platform screens at the station.'
      : '';

    const actionAdvice =
      worstRisk.riskLevel === 'RED' || worstRisk.riskLevel === 'ORANGE'
        ? bestAlt
          ? `Recommended action: prepare to switch to ${bestAlt.legs.map((l) => l.trainNumber).join(' + ')} (${bestAlt.recommendationReason})`
          : 'Recommended action: proceed to railway customer assistance immediately, as no automated alternative route is currently available.'
        : worstRisk.riskLevel === 'YELLOW'
          ? 'Recommended action: move toward the interchange exits before arrival and check platform signage immediately upon disembarking.'
          : 'Recommended action: stay on your scheduled itinerary; Fog Mode continues monitoring every leg automatically.';

    return {
      id,
      role: 'assistant',
      content: `Journey "${snap.journey.title}" is currently ${worstRisk.riskLevel} (estimated ${worstRisk.missProbability}% miss risk, confidence: ${worstRisk.confidenceLevel}). ${worstRisk.explanation} ${actionAdvice}${dataWarning}`,
      timestamp: nowIso,
      providerUsed: 'DETERMINISTIC_FALLBACK',
      referencedJourneyId: snap.journey.journeyId,
      suggestedActions,
    };
  }
}
