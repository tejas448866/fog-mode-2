import { Router } from 'express';
import crypto from 'node:crypto';
import { FogModeRepository, hashPassword, verifyPassword } from '@fogmode/db';
import {
  DEFAULT_USER_PREFERENCES,
  loginSchema,
  registerSchema,
} from '@fogmode/shared';
import { AuthenticatedRequest, createAuthMiddleware, signAuthToken } from '../middleware/auth.js';

function sanitizeUser<T extends { passwordHash?: string }>(user: T) {
  const { passwordHash: _removed, ...safe } = user;
  return safe;
}

export function createAuthRouter(repo: FogModeRepository, jwtSecret: string): Router {
  const router = Router();
  const requireAuth = createAuthMiddleware(jwtSecret);

  router.post('/register', async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }

    const existing = await repo.getUserByEmail(parsed.data.email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists' });
      return;
    }

    const now = new Date().toISOString();
    const userId = `usr_${crypto.randomUUID().slice(0, 12)}`;
    const user = {
      userId,
      email: parsed.data.email.toLowerCase(),
      name: parsed.data.name,
      phone: parsed.data.phone,
      role: 'PASSENGER' as const,
      passwordHash: hashPassword(parsed.data.password),
      preferences: structuredClone(DEFAULT_USER_PREFERENCES),
      createdAt: now,
      updatedAt: now,
    };

    await repo.saveUser(user);
    const token = signAuthToken({ userId: user.userId, email: user.email, role: user.role }, jwtSecret);
    res.status(201).json({ token, user: sanitizeUser(user) });
  });

  router.post('/login', async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }

    const user = await repo.getUserByEmail(parsed.data.email);
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const token = signAuthToken({ userId: user.userId, email: user.email, role: user.role }, jwtSecret);
    res.json({ token, user: sanitizeUser(user) });
  });

  router.post('/demo-login', async (_req, res) => {
    const user = await repo.getUserByEmail('demo@fogmode.ai');
    if (!user) {
      res.status(404).json({ error: 'Demo user is not seeded' });
      return;
    }
    const token = signAuthToken({ userId: user.userId, email: user.email, role: user.role }, jwtSecret);
    res.json({ token, user: sanitizeUser(user) });
  });

  router.post('/logout', (_req, res) => {
    res.json({ ok: true, message: 'Session terminated' });
  });

  router.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
    const user = await repo.getUserById(req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ user: sanitizeUser(user) });
  });

  return router;
}
