import { Router } from 'express';
import { FogModeRepository } from '@fogmode/db';

export function createStationsRouter(repo: FogModeRepository): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    const stations = await repo.listStations();
    res.json({ stations });
  });

  router.get('/:code', async (req, res) => {
    const station = await repo.getStation(String(req.params.code));
    if (!station) {
      res.status(404).json({ error: 'Station not found' });
      return;
    }
    res.json({ station });
  });

  router.put('/:code/transfer', async (req, res) => {
    const station = await repo.getStation(String(req.params.code));
    if (!station) {
      res.status(404).json({ error: 'Station not found' });
      return;
    }
    const { baseTransferMinutes, currentCrowdLevel } = req.body as {
      baseTransferMinutes?: number;
      currentCrowdLevel?: 'LOW' | 'MODERATE' | 'HIGH' | 'SEVERE' | 'UNKNOWN';
    };

    const updated = {
      ...station,
      ...(typeof baseTransferMinutes === 'number' && baseTransferMinutes > 0
        ? { baseTransferMinutes }
        : {}),
      ...(currentCrowdLevel
        ? {
            currentCrowdLevel,
            crowdDataSource: 'SIMULATED' as const,
            crowdUpdatedAt: new Date().toISOString(),
          }
        : {}),
    };
    await repo.saveStation(updated);
    res.json({ station: updated });
  });

  return router;
}
