# AWS Serverless Deployment Guide (AWS SAM)

## Prerequisites
1. AWS CLI v2 configured with deployment permissions (`aws configure`).
2. AWS SAM CLI (`sam --version`).
3. Node.js 20+ (`npm run build` compiled prior to `sam build`).

## Build & Deploy
From `fog-mode-2/`:
```powershell
npm install
npm run build
cd packages/aws-infra
sam build --template-file template.yaml
sam deploy --config-env demo
```

For production (`prod` stage with live rail provider):
```powershell
sam deploy --config-env prod --parameter-overrides "Stage=prod TrainDataProvider=live-adapter JwtSecret=<strong-secret>"
```

## Deployed Resources
- **Amazon API Gateway (HTTP API)** -> `ApiLambdaFunction`
- **Amazon EventBridge** (`rate(1 minute)`) -> `ScheduledMonitorLambda` -> **Amazon SQS** (`MonitoringEvaluationQueue` + DLQ)
- **SQS Worker Lambda** (`RiskWorkerLambda`) -> **Amazon DynamoDB** (`FogModeMainTable`) + **Amazon SNS** (`PassengerAlertsTopic`)
- **Amazon Cognito** (`FogModeUserPool` + `FogModeUserPoolClient`)
- **Amazon Bedrock** (`Converse` / `InvokeModel` least-privilege policy)
- **Amazon Location Service** (`FogModePlaceIndex`)
- **Amazon CloudWatch** (`DlqDepthAlarm`)
