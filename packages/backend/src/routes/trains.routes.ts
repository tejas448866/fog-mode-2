import { Router } from 'express';
import { FogModeServices } from '../services/monitoringOrchestrator.js';

export function createTrainsRouter(services: FogModeServices): Router {
  const router = Router();

  router.get('/:trainNumber/status', async (req, res) => {
    const trainNumber = String(req.params.trainNumber);
    const cached = await services.repo.getTrainStatus(trainNumber);
    if (cached) {
      res.json({ trainStatus: cached });
      return;
    }
    const now = new Date().toISOString();
    const status = await services.trainProvider.getTrainStatus(
      {
        legId: 'lookup',
        sequence: 0,
        trainNumber,
        trainName: `Train ${trainNumber}`,
        originStationCode: 'UNK',
        originStationName: 'Origin',
        destinationStationCode: 'UNK',
        destinationStationName: 'Destination',
        scheduledDeparture: now,
        scheduledArrival: new Date(Date.now() + 90 * 60000).toISOString(),
      },
      now
    );
    res.json({ trainStatus: status });
  });

  return router;
}
