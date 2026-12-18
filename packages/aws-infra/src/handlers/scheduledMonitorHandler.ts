import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs';
import { DynamoDbRepository } from '@fogmode/db';

const sqs = new SQSClient({ region: process.env.AWS_REGION ?? 'us-east-1' });

/**
 * EventBridge-triggered Lambda that queries monitored journeys via GSI1 (zero scans)
 * and fans them out into SQS for isolated, retryable connection-risk evaluation.
 */
export const handler = async () => {
  const tableName = process.env.DYNAMODB_TABLE_NAME ?? 'fogmode-main-demo';
  const queueUrl = process.env.SQS_MONITOR_QUEUE_URL;
  if (!queueUrl) {
    throw new Error('SQS_MONITOR_QUEUE_URL is required');
  }

  const repo = new DynamoDbRepository(tableName);
  const journeys = await repo.listAllMonitoredJourneys();

  for (const j of journeys) {
    await sqs.send(
      new SendMessageCommand({
        QueueUrl: queueUrl,
        MessageBody: JSON.stringify({ userId: j.userId, journeyId: j.journeyId }),
      })
    );
  }

  return { queuedCount: journeys.length };
};
