import { Router, type Request, type Response, type NextFunction } from 'express';
import type { Pool } from 'pg';
import { z } from 'zod';
import { validate } from '../validate.js';
import { daysBetween, round1, todayString } from '../utils.js';

const mealSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name darf nicht leer sein')
    .max(300, 'Name darf maximal 300 Zeichen haben'),
});

const idSchema = z.coerce.number().int().positive();

export function createMealsRouter(pool: Pool): Router {
  const router = Router();

  // GET /api/meals?search=&limit=  -> Suche + Liste (case-insensitive, alphabetisch)
  router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
      let limit = 20;
      const rawLimit = req.query.limit;
      if (typeof rawLimit === 'string' && rawLimit !== '') {
        const parsed = Number(rawLimit);
        if (Number.isFinite(parsed) && parsed > 0 && parsed <= 100) {
          limit = parsed;
        }
      }
      const { rows } = await pool.query(
        `SELECT id, name, created_at
           FROM mealz
          WHERE $1 = '' OR LOWER(name) LIKE '%' || LOWER($1) || '%'
          ORDER BY name ASC
          LIMIT $2`,
        [search, limit],
      );
      res.json(rows);
    } catch (err) {
      next(err);
    }
  });

  // POST /api/meals -> Neue Mahlzeit; bei Duplikat 409 mit bestehender ID
  router.post('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { name } = validate(mealSchema, req.body);
      const existing = await pool.query(
        'SELECT id, name FROM mealz WHERE LOWER(name) = LOWER($1)',
        [name],
      );
      if (existing.rowCount) {
        const row = existing.rows[0];
        return res
          .status(409)
          .json({ id: row.id, name: row.name, message: 'Mahlzeit existiert bereits' });
      }
      const { rows } = await pool.query(
        'INSERT INTO mealz (name) VALUES ($1) RETURNING id, name, created_at',
        [name],
      );
      res.status(201).json(rows[0]);
    } catch (err) {
      next(err);
    }
  });

  // PATCH /api/meals/:id -> Umbenennen (eindeutig, case-insensitive)
  router.patch('/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = idSchema.parse(req.params.id);
      const { name } = validate(mealSchema, req.body);
      const dup = await pool.query(
        'SELECT id FROM mealz WHERE LOWER(name) = LOWER($1) AND id <> $2',
        [name, id],
      );
      if (dup.rowCount) {
        return res.status(409).json({ message: 'Mahlzeit existiert bereits' });
      }
      const { rows } = await pool.query(
        'UPDATE mealz SET name = $1 WHERE id = $2 RETURNING id, name, created_at',
        [name, id],
      );
      if (!rows.length) {
        return res.status(404).json({ message: 'Mahlzeit nicht gefunden' });
      }
      res.json(rows[0]);
    } catch (err) {
      next(err);
    }
  });

  // DELETE /api/meals/:id -> Löschen (entfernt Planungen via CASCADE)
  router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = idSchema.parse(req.params.id);
      const { rows } = await pool.query('DELETE FROM mealz WHERE id = $1 RETURNING id', [id]);
      if (!rows.length) {
        return res.status(404).json({ message: 'Mahlzeit nicht gefunden' });
      }
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  // GET /api/meals/stats -> Statistik je Mahlzeit
  router.get('/stats', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const { rows } = await pool.query(
        `SELECT m.id,
                m.name,
                COUNT(p.id)::int                AS total,
                MAX(p.plan_date)::text          AS last_planned,
                MIN(p.plan_date)::text          AS first_planned
           FROM mealz m
           LEFT JOIN plans p ON p.meal_id = m.id
          GROUP BY m.id, m.name
          ORDER BY m.name ASC`,
      );

      const today = todayString();
      const stats = rows.map((r) => {
        const total = r.total ?? 0;
        let avgPerWeek = 0;
        let weeksSinceLast: number | null = null;

        if (total > 0 && r.first_planned) {
          const weeksSinceFirst = Math.max(
            1,
            Math.ceil(daysBetween(new Date(r.first_planned), new Date(today)) / 7),
          );
          avgPerWeek = round1(total / weeksSinceFirst);
        }
        if (r.last_planned) {
          weeksSinceLast = Math.floor(daysBetween(new Date(r.last_planned), new Date(today)) / 7);
        }

        return {
          id: r.id,
          name: r.name,
          total,
          avg_per_week: avgPerWeek,
          last_planned: r.last_planned ?? null,
          weeks_since_last: weeksSinceLast,
        };
      });

      res.json(stats);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
