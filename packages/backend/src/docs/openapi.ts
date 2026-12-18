export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'FOG MODE 2.0 API',
    version: '2.0.0',
    description:
      'AI-Powered Railway Connection Protection & Journey Recovery Platform API. Supports multi-train monitoring, predictive connection-risk scoring, smart alternative route recovery, intelligent alert deduplication, Amazon Bedrock / deterministic AI assistant, and full Demo Simulation controls.',
  },
  servers: [
    { url: 'http://localhost:4000', description: 'Local Development & Demo Server' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/api/health': {
      get: {
        tags: ['System'],
        summary: 'Health check & active provider diagnostics',
        security: [],
        responses: { '200': { description: 'Service healthy' } },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Authentication'],
        summary: 'Register a new passenger account',
        security: [],
        responses: { '201': { description: 'Account created with JWT token' }, '409': { description: 'Email already exists' } },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Authentication'],
        summary: 'Authenticate passenger with email and password',
        security: [],
        responses: { '200': { description: 'Authenticated' }, '401': { description: 'Invalid credentials' } },
      },
    },
    '/api/auth/demo-login': {
      post: {
        tags: ['Authentication'],
        summary: 'One-click login for Demo Judge / Demo Passenger',
        security: [],
        responses: { '200': { description: 'Authenticated as demo@fogmode.ai' } },
      },
    },
    '/api/profile': {
      get: {
        tags: ['Profile'],
        summary: 'Get user profile, preferences, and GPS/manual location state',
        responses: { '200': { description: 'Profile payload' } },
      },
    },
    '/api/profile/preferences': {
      put: {
        tags: ['Profile'],
        summary: 'Update walking speed, safety buffer, emergency journey mode, notification & privacy preferences',
        responses: { '200': { description: 'Updated profile' } },
      },
    },
    '/api/profile/location': {
      put: {
        tags: ['Profile'],
        summary: 'Update passenger GPS or manual station location (requires explicit GPS consent)',
        responses: { '200': { description: 'Updated location context' }, '403': { description: 'GPS consent not granted' } },
      },
    },
    '/api/journeys': {
      get: {
        tags: ['Journeys'],
        summary: 'List and evaluate all journeys for the authenticated user',
        responses: { '200': { description: 'Evaluated journey snapshots' } },
      },
      post: {
        tags: ['Journeys'],
        summary: 'Create a new multi-train protected journey (minimum 2 legs)',
        responses: { '201': { description: 'Journey created and evaluated' } },
      },
    },
    '/api/journeys/{id}': {
      get: {
        tags: ['Journeys'],
        summary: 'Get live evaluated monitoring snapshot for a journey',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Monitoring snapshot' }, '404': { description: 'Not found' } },
      },
      put: {
        tags: ['Journeys'],
        summary: 'Update journey details, legs, or emergency overrides',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Updated snapshot' } },
      },
      delete: {
        tags: ['Journeys'],
        summary: 'Delete a saved journey',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Deleted' } },
      },
    },
    '/api/journeys/{id}/monitoring': {
      post: {
        tags: ['Journeys'],
        summary: 'Start or pause background monitoring for a journey',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Monitoring toggled' } },
      },
    },
    '/api/journeys/{id}/evaluate': {
      post: {
        tags: ['Risk & Routes'],
        summary: 'Trigger immediate risk engine recalculation for a journey',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Fresh risk assessments and routes' } },
      },
    },
    '/api/journeys/{id}/recover': {
      post: {
        tags: ['Risk & Routes'],
        summary: 'Adopt a recommended alternative route and continue monitoring revised itinerary',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Journey recovered' } },
      },
    },
    '/api/journeys/{id}/risk-history': {
      get: {
        tags: ['Risk & Routes'],
        summary: 'Get chronological risk assessment audit history',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Risk history records' } },
      },
    },
    '/api/journeys/{id}/routes': {
      get: {
        tags: ['Risk & Routes'],
        summary: 'Search and rank alternative recovery routes',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Alternative route options' } },
      },
    },
    '/api/stations': {
      get: {
        tags: ['Stations'],
        summary: 'List all railway interchange stations with transfer & accessibility metadata',
        responses: { '200': { description: 'Station list' } },
      },
    },
    '/api/stations/{code}/transfer': {
      put: {
        tags: ['Stations'],
        summary: 'Update manual station transfer time or crowd level override',
        parameters: [{ name: 'code', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Updated station' } },
      },
    },
    '/api/trains/{trainNumber}/status': {
      get: {
        tags: ['Trains'],
        summary: 'Get latest train running status with data-source transparency metadata',
        parameters: [{ name: 'trainNumber', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Train status' } },
      },
    },
    '/api/notifications': {
      get: {
        tags: ['Notifications'],
        summary: 'List categorized alert notifications and unread count',
        responses: { '200': { description: 'Notifications list' } },
      },
    },
    '/api/notifications/{id}/read': {
      patch: {
        tags: ['Notifications'],
        summary: 'Mark a notification read or unread',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Updated' } },
      },
    },
    '/api/assistant/chat': {
      post: {
        tags: ['AI Assistant'],
        summary: 'Ask the journey-aware AI travel assistant (Amazon Bedrock or deterministic fallback)',
        responses: { '200': { description: 'Assistant reply' } },
      },
    },
    '/api/demo/train': {
      post: {
        tags: ['Demo Simulation'],
        summary: 'Inject delay, cancellation, stale age, or API unavailability for a train',
        responses: { '200': { description: 'Updated simulation state and recalculated journeys' } },
      },
    },
    '/api/demo/station': {
      post: {
        tags: ['Demo Simulation'],
        summary: 'Override station crowd density or platform transfer time',
        responses: { '200': { description: 'Updated simulation state' } },
      },
    },
    '/api/demo/outage': {
      post: {
        tags: ['Demo Simulation'],
        summary: 'Simulate global train-data API outage',
        responses: { '200': { description: 'Updated simulation state' } },
      },
    },
    '/api/demo/trigger-risk': {
      post: {
        tags: ['Demo Simulation'],
        summary: 'One-click trigger for YELLOW/ORANGE/RED connection risk event',
        responses: { '200': { description: 'Triggered risk evaluation' } },
      },
    },
    '/api/demo/reset': {
      post: {
        tags: ['Demo Simulation'],
        summary: 'Reset all demo overrides back to baseline',
        responses: { '200': { description: 'Reset complete' } },
      },
    },
  },
};
