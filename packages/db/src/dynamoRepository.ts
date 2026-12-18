import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import {
  AlternativeRouteOption,
  ConnectionRiskAssessment,
  DemoSimulationState,
  Journey,
  NotificationRecord,
  PassengerLocationContext,
  StationInfo,
  TrainStatus,
} from '@fogmode/shared';
import { DdbKeys, FogModeRepository, StoredUserRecord } from './repository.js';

/**
 * Production Amazon DynamoDB repository using a Single-Table Design with GSI1.
 * Every access pattern uses GetItem or Query on PK/SK or GSI1PK/GSI1SK—zero table scans.
 */
export class DynamoDbRepository implements FogModeRepository {
  private readonly docClient: DynamoDBDocumentClient;

  constructor(
    private readonly tableName: string,
    region = process.env.AWS_REGION ?? 'us-east-1'
  ) {
    const rawClient = new DynamoDBClient({ region });
    this.docClient = DynamoDBDocumentClient.from(rawClient, {
      marshallOptions: { removeUndefinedValues: true },
    });
  }

  async getUserById(userId: string): Promise<StoredUserRecord | null> {
    const res = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: DdbKeys.userPk(userId), SK: DdbKeys.userProfileSk() },
      })
    );
    return (res.Item?.payload as StoredUserRecord) ?? null;
  }

  async getUserByEmail(email: string): Promise<StoredUserRecord | null> {
    const res = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :pk AND GSI1SK = :sk',
        ExpressionAttributeValues: {
          ':pk': DdbKeys.emailGsiPk(email),
          ':sk': 'USER',
        },
        Limit: 1,
      })
    );
    return (res.Items?.[0]?.payload as StoredUserRecord) ?? null;
  }

  async saveUser(user: StoredUserRecord): Promise<void> {
    await this.docClient.send(
      new PutCommand({
        TableName: this.tableName,
        Item: {
          PK: DdbKeys.userPk(user.userId),
          SK: DdbKeys.userProfileSk(),
          GSI1PK: DdbKeys.emailGsiPk(user.email),
          GSI1SK: 'USER',
          EntityType: 'USER',
          updatedAt: user.updatedAt,
          payload: user,
        },
      })
    );
  }

  async listJourneysByUser(userId: string): Promise<Journey[]> {
    const res = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefix)',
        ExpressionAttributeValues: {
          ':pk': DdbKeys.userPk(userId),
          ':prefix': 'JOURNEY#',
        },
      })
    );
    return (res.Items ?? [])
      .map((item) => item.payload as Journey)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async listAllMonitoredJourneys(): Promise<Journey[]> {
    const res = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :pk',
        ExpressionAttributeValues: {
          ':pk': DdbKeys.monitoringGsiPk(true),
        },
      })
    );
    return (res.Items ?? [])
      .map((item) => item.payload as Journey)
      .filter((j) => j.status !== 'COMPLETED');
  }

  async getJourney(userId: string, journeyId: string): Promise<Journey | null> {
    const res = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: DdbKeys.userPk(userId), SK: DdbKeys.journeySk(journeyId) },
      })
    );
    return (res.Item?.payload as Journey) ?? null;
  }

  async saveJourney(journey: Journey): Promise<void> {
    await this.docClient.send(
      new PutCommand({
        TableName: this.tableName,
        Item: {
          PK: DdbKeys.userPk(journey.userId),
          SK: DdbKeys.journeySk(journey.journeyId),
          GSI1PK: DdbKeys.monitoringGsiPk(journey.monitoringEnabled),
          GSI1SK: journey.journeyId,
          EntityType: 'JOURNEY',
          updatedAt: journey.updatedAt,
          payload: journey,
        },
      })
    );
  }

  async deleteJourney(userId: string, journeyId: string): Promise<boolean> {
    await this.docClient.send(
      new DeleteCommand({
        TableName: this.tableName,
        Key: { PK: DdbKeys.userPk(userId), SK: DdbKeys.journeySk(journeyId) },
      })
    );
    return true;
  }

  async listStations(): Promise<StationInfo[]> {
    const res = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :pk',
        ExpressionAttributeValues: { ':pk': DdbKeys.stationListGsiPk() },
      })
    );
    return (res.Items ?? []).map((i) => i.payload as StationInfo);
  }

  async getStation(stationCode: string): Promise<StationInfo | null> {
    const res = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: DdbKeys.stationPk(stationCode), SK: 'META' },
      })
    );
    return (res.Item?.payload as StationInfo) ?? null;
  }

  async saveStation(station: StationInfo): Promise<void> {
    await this.docClient.send(
      new PutCommand({
        TableName: this.tableName,
        Item: {
          PK: DdbKeys.stationPk(station.stationCode),
          SK: 'META',
          GSI1PK: DdbKeys.stationListGsiPk(),
          GSI1SK: station.stationCode.toUpperCase(),
          EntityType: 'STATION',
          updatedAt: station.crowdUpdatedAt,
          payload: station,
        },
      })
    );
  }

  async getTrainStatus(trainNumber: string): Promise<TrainStatus | null> {
    const res = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: DdbKeys.trainPk(trainNumber), SK: 'STATUS' },
      })
    );
    return (res.Item?.payload as TrainStatus) ?? null;
  }

  async saveTrainStatus(status: TrainStatus): Promise<void> {
    await this.docClient.send(
      new PutCommand({
        TableName: this.tableName,
        Item: {
          PK: DdbKeys.trainPk(status.trainNumber),
          SK: 'STATUS',
          EntityType: 'TRAIN_STATUS',
          updatedAt: status.lastUpdatedAt,
          payload: status,
        },
      })
    );
  }

  async appendRiskAssessments(assessments: ConnectionRiskAssessment[]): Promise<void> {
    for (const a of assessments) {
      await this.docClient.send(
        new PutCommand({
          TableName: this.tableName,
          Item: {
            PK: DdbKeys.journeyPk(a.journeyId),
            SK: DdbKeys.riskSk(a.calculationTimestamp, a.connectionIndex),
            EntityType: 'RISK_ASSESSMENT',
            updatedAt: a.calculationTimestamp,
            payload: a,
          },
        })
      );
    }
  }

  async getRiskHistory(journeyId: string, limit = 50): Promise<ConnectionRiskAssessment[]> {
    const res = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefix)',
        ExpressionAttributeValues: {
          ':pk': DdbKeys.journeyPk(journeyId),
          ':prefix': 'RISK#',
        },
        ScanIndexForward: false,
        Limit: limit,
      })
    );
    return (res.Items ?? []).map((i) => i.payload as ConnectionRiskAssessment);
  }

  async getLatestRiskAssessments(journeyId: string): Promise<ConnectionRiskAssessment[]> {
    const history = await this.getRiskHistory(journeyId, 25);
    const latest = new Map<number, ConnectionRiskAssessment>();
    for (const item of history) {
      if (!latest.has(item.connectionIndex)) {
        latest.set(item.connectionIndex, item);
      }
    }
    return [...latest.values()].sort((a, b) => a.connectionIndex - b.connectionIndex);
  }

  async saveAlternativeRoutes(journeyId: string, routes: AlternativeRouteOption[]): Promise<void> {
    for (const r of routes) {
      await this.docClient.send(
        new PutCommand({
          TableName: this.tableName,
          Item: {
            PK: DdbKeys.journeyPk(journeyId),
            SK: DdbKeys.altSk(r.routeId),
            EntityType: 'ALT_ROUTE',
            updatedAt: new Date().toISOString(),
            payload: r,
          },
        })
      );
    }
  }

  async getAlternativeRoutes(journeyId: string): Promise<AlternativeRouteOption[]> {
    const res = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefix)',
        ExpressionAttributeValues: {
          ':pk': DdbKeys.journeyPk(journeyId),
          ':prefix': 'ALT#',
        },
      })
    );
    return (res.Items ?? []).map((i) => i.payload as AlternativeRouteOption);
  }

  async listNotifications(userId: string, limit = 100): Promise<NotificationRecord[]> {
    const res = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefix)',
        ExpressionAttributeValues: {
          ':pk': DdbKeys.userPk(userId),
          ':prefix': 'NOTIF#',
        },
        ScanIndexForward: false,
        Limit: limit,
      })
    );
    return (res.Items ?? []).map((i) => i.payload as NotificationRecord);
  }

  async saveNotifications(notifications: NotificationRecord[]): Promise<void> {
    for (const n of notifications) {
      await this.docClient.send(
        new PutCommand({
          TableName: this.tableName,
          Item: {
            PK: DdbKeys.userPk(n.userId),
            SK: DdbKeys.notifSk(n.createdAt, n.notificationId),
            GSI1PK: n.journeyId ? DdbKeys.journeyPk(n.journeyId) : 'NO_JOURNEY',
            GSI1SK: n.createdAt,
            EntityType: 'NOTIFICATION',
            updatedAt: n.createdAt,
            payload: n,
          },
        })
      );
    }
  }

  async markNotificationRead(
    userId: string,
    notificationId: string,
    read: boolean
  ): Promise<boolean> {
    const all = await this.listNotifications(userId, 100);
    const target = all.find((n) => n.notificationId === notificationId);
    if (!target) return false;
    target.read = read;
    await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: {
          PK: DdbKeys.userPk(userId),
          SK: DdbKeys.notifSk(target.createdAt, target.notificationId),
        },
        UpdateExpression: 'SET payload = :p',
        ExpressionAttributeValues: { ':p': target },
      })
    );
    return true;
  }

  async markAllNotificationsRead(userId: string): Promise<number> {
    const all = await this.listNotifications(userId, 100);
    let count = 0;
    for (const n of all) {
      if (!n.read) {
        await this.markNotificationRead(userId, n.notificationId, true);
        count++;
      }
    }
    return count;
  }

  async saveLocationContext(userId: string, location: PassengerLocationContext): Promise<void> {
    await this.docClient.send(
      new PutCommand({
        TableName: this.tableName,
        Item: {
          PK: DdbKeys.userPk(userId),
          SK: DdbKeys.locationSk(),
          EntityType: 'LOCATION',
          updatedAt: location.updatedAt,
          payload: location,
        },
      })
    );
  }

  async getLocationContext(userId: string): Promise<PassengerLocationContext | null> {
    const res = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: DdbKeys.userPk(userId), SK: DdbKeys.locationSk() },
      })
    );
    return (res.Item?.payload as PassengerLocationContext) ?? null;
  }

  async getDemoState(): Promise<DemoSimulationState | null> {
    const res = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: DdbKeys.demoPk(), SK: 'CONFIG' },
      })
    );
    return (res.Item?.payload as DemoSimulationState) ?? null;
  }

  async saveDemoState(state: DemoSimulationState): Promise<void> {
    await this.docClient.send(
      new PutCommand({
        TableName: this.tableName,
        Item: {
          PK: DdbKeys.demoPk(),
          SK: 'CONFIG',
          EntityType: 'DEMO_STATE',
          updatedAt: state.lastModifiedAt,
          payload: state,
        },
      })
    );
  }
}
