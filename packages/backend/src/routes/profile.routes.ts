import { Router } from 'express';
import { FogModeRepository } from '@fogmode/db';
import { PassengerLocationContext, updatePreferencesSchema } from '@fogmode/shared';
import { AuthenticatedRequest } from '../middleware/auth.js';

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function createProfileRouter(repo: FogModeRepository): Router {
  const router = Router();

  router.get('/', async (req: AuthenticatedRequest, res) => {
    const user = await repo.getUserById(req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const { passwordHash: _pw, ...safe } = user;
    const location = await repo.getLocationContext(req.auth!.userId);
    res.json({ user: safe, location });
  });

  router.put('/preferences', async (req: AuthenticatedRequest, res) => {
    const parsed = updatePreferencesSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }

    const user = await repo.getUserById(req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const p = parsed.data.preferences;
    const updated = {
      ...user,
      name: parsed.data.name ?? user.name,
      phone: parsed.data.phone ?? user.phone,
      preferences: {
        ...user.preferences,
        ...(p?.walkingSpeed ? { walkingSpeed: p.walkingSpeed } : {}),
        ...(typeof p?.safetyBufferMinutes === 'number'
          ? { safetyBufferMinutes: p.safetyBufferMinutes }
          : {}),
        emergencyRequirements: {
          ...user.preferences.emergencyRequirements,
          ...(p?.emergencyRequirements ?? {}),
        },
        notifications: {
          ...user.preferences.notifications,
          ...(p?.notifications ?? {}),
        },
        privacy: {
          ...user.preferences.privacy,
          ...(p?.privacy ?? {}),
        },
      },
      updatedAt: new Date().toISOString(),
    };

    await repo.saveUser(updated);
    const { passwordHash: _pw, ...safe } = updated;
    res.json({ user: safe });
  });

  router.put('/location', async (req: AuthenticatedRequest, res) => {
    const user = await repo.getUserById(req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const { consentGranted, mode, lat, lng, manualStationCode } = req.body as {
      consentGranted?: boolean;
      mode?: 'GPS' | 'MANUAL' | 'UNSET';
      lat?: number;
      lng?: number;
      manualStationCode?: string;
    };

    if (mode === 'GPS' && !consentGranted && !user.preferences.privacy.gpsConsentGranted) {
      res.status(403).json({
        error: 'GPS location access denied: explicit passenger consent is required.',
      });
      return;
    }

    const stations = await repo.listStations();
    let nearestStationCode = manualStationCode;
    let distanceToStationMeters: number | undefined;
    let estimatedWalkToStationMinutes: number | undefined;

    if (mode === 'GPS' && typeof lat === 'number' && typeof lng === 'number' && stations.length > 0) {
      let bestDist = Infinity;
      for (const st of stations) {
        const d = haversineMeters(lat, lng, st.lat, st.lng);
        if (d < bestDist) {
          bestDist = d;
          nearestStationCode = st.stationCode;
        }
      }
      distanceToStationMeters = bestDist;
      estimatedWalkToStationMinutes = Math.max(1, Math.round(bestDist / 72));
    } else if (mode === 'MANUAL' && manualStationCode) {
      distanceToStationMeters = 350;
      estimatedWalkToStationMinutes = 5;
    }

    const location: PassengerLocationContext = {
      consentGranted: Boolean(consentGranted ?? user.preferences.privacy.gpsConsentGranted),
      mode: mode ?? 'UNSET',
      lat: mode === 'GPS' ? lat : undefined,
      lng: mode === 'GPS' ? lng : undefined,
      nearestStationCode,
      distanceToStationMeters,
      estimatedWalkToStationMinutes,
      updatedAt: new Date().toISOString(),
    };

    await repo.saveLocationContext(user.userId, location);
    if (typeof consentGranted === 'boolean') {
      user.preferences.privacy.gpsConsentGranted = consentGranted;
      user.updatedAt = new Date().toISOString();
      await repo.saveUser(user);
    }

    res.json({ location });
  });

  return router;
}
