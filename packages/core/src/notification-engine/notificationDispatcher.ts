import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';
import { NotificationChannel, NotificationRecord, UserProfile } from '@fogmode/shared';

export interface NotificationDeliveryReceipt {
  notificationId: string;
  channel: NotificationChannel;
  status: 'DELIVERED' | 'SIMULATED' | 'SKIPPED' | 'FAILED';
  provider: string;
  timestamp: string;
  detail?: string;
}

export class NotificationDispatcher {
  private snsClient: SNSClient | null = null;
  private deliveryLog: NotificationDeliveryReceipt[] = [];

  constructor(
    private readonly config: {
      awsRegion?: string;
      snsTopicArn?: string;
    } = {}
  ) {
    if (this.config.snsTopicArn) {
      this.snsClient = new SNSClient({ region: this.config.awsRegion ?? 'us-east-1' });
    }
  }

  getDeliveryLog(): NotificationDeliveryReceipt[] {
    return [...this.deliveryLog];
  }

  async dispatch(
    notification: NotificationRecord,
    user?: Pick<UserProfile, 'email' | 'phone' | 'name'>
  ): Promise<NotificationDeliveryReceipt[]> {
    const receipts: NotificationDeliveryReceipt[] = [];
    const now = new Date().toISOString();

    for (const channel of notification.channelsAttempted) {
      if (channel === 'IN_APP' || channel === 'PUSH') {
        receipts.push({
          notificationId: notification.notificationId,
          channel,
          status: 'DELIVERED',
          provider: channel === 'IN_APP' ? 'fogmode-inapp-store' : 'web-push-channel',
          timestamp: now,
          detail: `${channel} alert queued for ${user?.email ?? notification.userId}`,
        });
        continue;
      }

      if ((channel === 'SMS' || channel === 'EMAIL') && this.snsClient && this.config.snsTopicArn) {
        try {
          await this.snsClient.send(
            new PublishCommand({
              TopicArn: this.config.snsTopicArn,
              Subject: `[Fog Mode ${notification.severity}] ${notification.title}`.slice(0, 99),
              Message: `${notification.title}\n\n${notification.message}\n\nCategory: ${notification.category}`,
              MessageAttributes: {
                channel: { DataType: 'String', StringValue: channel },
                severity: { DataType: 'String', StringValue: String(notification.severity) },
                userId: { DataType: 'String', StringValue: notification.userId },
              },
            })
          );
          receipts.push({
            notificationId: notification.notificationId,
            channel,
            status: 'DELIVERED',
            provider: 'aws-sns',
            timestamp: now,
            detail: `Published to SNS topic ${this.config.snsTopicArn}`,
          });
        } catch (err) {
          receipts.push({
            notificationId: notification.notificationId,
            channel,
            status: 'FAILED',
            provider: 'aws-sns',
            timestamp: now,
            detail: (err as Error).message,
          });
        }
      } else {
        receipts.push({
          notificationId: notification.notificationId,
          channel,
          status: 'SIMULATED',
          provider: 'demo-notification-simulator',
          timestamp: now,
          detail: `Simulated ${channel} delivery to ${
            channel === 'SMS' ? user?.phone || 'demo-phone' : user?.email || 'demo-email'
          }`,
        });
      }
    }

    this.deliveryLog = [...receipts, ...this.deliveryLog].slice(0, 200);
    return receipts;
  }
}
