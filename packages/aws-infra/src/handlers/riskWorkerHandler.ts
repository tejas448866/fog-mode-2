import type { SQSEvent } from 'aws-lambda';
import { createFogModeApp } from '@fogmode/backend';

let cachedOrchestrator: Awaited<ReturnType<typeof createFogModeApp>>['orchestrator'] | null = null;

/**
 * SQS Worker Lambda that evaluates connection risk for each queued journey,
 * updates DynamoDB, searches alternative routes, and dispatches SNS alerts.
 */
export const handler = async (event: SQSEvent) => {
  if (!cachedOrchestrator) {
    const built = await createFogModeApp();
    cachedOrchestrator = built.orchestrator;
  }

  for (const record of event.Records) {
    const payload = JSON.parse(record.body) as { userId: string; journeyId: string };
    await cachedOrchestrator.evaluateAndPersistJourney(payload.userId, payload.journeyId);
  }

  return { processed: event.Records.length };
};
