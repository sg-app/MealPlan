import { Router, type Request, type Response, type NextFunction } from 'express';
import type { Pool } from 'pg';
import { z } from 'zod';
import { validate } from '../validate.js';
import { addDaysToDateString } from '../utils.js';

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Datum muss im Format YYYY-MM-DD sein')
  .refine((s) => !Number.isNaN(Date.parse(s)), 'Ungültiges Datum');

const slotSchema = z.coerce
  .number()
  .int()
  .min(0, 'Slot muss 0-2 sein')
  .max(2, 'Slot muss 0-2 sein');

const beilagenSchema = z
  .array(z.string().trim().min(1, 'Beilage darf nicht leer sein').max(100))
  .max(20, 'Es sind höchstens 20 Beilagen erlaubt')
  .optional();

const putBodySchema = z.object({
  meal_id: z.coerce.number().int().positive('meal_id muss eine positive Ganzzahl sein'),
  beilagen: beilagenSchema,
});

function isDateString(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function createPlansRouter(pool: Pool): Router {
  const router = Router();

  // GET /api/plans?week_start=YYYY-MM-DD -> alle Einträge Montag-Sonntag dieser Woche
  router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Wird nicht übergeben -> aktuelle Woche (Montag)
      let start: string;
      if (isDateString(req.query.week_start)) {
        start = dateSchema.parse(req.query.week_start);
      } else {
        const today = new Date();
        const day = today.getDay(); // 0=Sonntag
        const diffToMonday = (day + 6) % 7;
        const monday = new Date(today);
        monday.setDate(today.getDate() - diffToMonday);
        start = monday.toISOString().slice(0, 10);
      }

      const dates = Array.from({ length: 7 }, (_, i) => addDaysToDateString(start, i));
      const { rows } = await pool.query(
        `SELECT p.id,
                p.meal_id,
                p.slot,
                p.plan_date::text AS plan_date,
                p.beilagen,
                m.name            AS meal_name
           FROM plans p
           JOIN mealz m ON m.id = p.meal_id
          WHERE p.plan_date = ANY($1::date[])
          ORDER BY p.plan_date ASC, p.slot ASC`,
        [dates],
      );
      res.json(rows);
    } catch (err) {
      next(err);
    }
  });

  // PUT /api/plans/:slot/:date -> Eintrag setzen/ändern (Body: { meal_id })
  router.put('/:slot/:date', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const slot = slotSchema.parse(req.params.slot);
      const planDate = dateSchema.parse(req.params.date);
      const { meal_id, beilagen } = validate(putBodySchema, req.body);

      const meal = await pool.query('SELECT id FROM mealz WHERE id = $1', [meal_id]);
      if (!meal.rowCount) {
        return res.status(404).json({ message: 'Mahlzeit nicht gefunden' });
      }

      const { rows } = await pool.query(
        `INSERT INTO plans (meal_id, slot, plan_date, beilagen)
         VALUES ($1, $2, $3::date, $4)
         ON CONFLICT (slot, plan_date)
         DO UPDATE SET meal_id = EXCLUDED.meal_id,
                       beilagen = EXCLUDED.beilagen
         RETURNING id,
                   meal_id,
                   slot,
                   plan_date::text AS plan_date,
                   beilagen`,
        [meal_id, slot, planDate, beilagen ?? null],
      );
      res.status(200).json(rows[0]);
    } catch (err) {
      next(err);
    }
  });

  // DELETE /api/plans/:slot/:date -> Eintrag entfernen
  router.delete('/:slot/:date', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const slot = slotSchema.parse(req.params.slot);
      const planDate = dateSchema.parse(req.params.date);

      const { rows } = await pool.query(
        'DELETE FROM plans WHERE slot = $1 AND plan_date = $2::date RETURNING id',
        [slot, planDate],
      );
      if (!rows.length) {
        return res.status(404).json({ message: 'Kein Planungseintrag vorhanden' });
      }
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  return router;
}
