import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import type { Pool } from 'pg';
import { ZodError } from 'zod';
import { createPlansRouter } from './routes/plans.js';
import { createMealsRouter } from './routes/meals.js';

export function createApp(pool: Pool): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, version: process.env.VERSION ?? '0.0.0-dev' });
  });

  app.use('/api/meals', createMealsRouter(pool));
  app.use('/api/plans', createPlansRouter(pool));

  // 404 für unbekannte API-Routen
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ message: 'Route nicht gefunden' });
  });

  // Zentraler Fehler-Handler
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ZodError) {
      return res.status(400).json({ message: err.issues.map((i) => i.message).join('; ') });
    }
    const status = typeof err?.status === 'number' ? err.status : 500;
    if (status >= 500) {
      console.error(err);
    }
    res.status(status).json({ message: err?.message ?? 'Interner Serverfehler' });
  });

  return app;
}
