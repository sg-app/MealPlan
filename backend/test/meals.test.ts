import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createTestContext, type TestContext } from './helpers.js';

let ctx: TestContext;

before(async () => {
  ctx = await createTestContext();
});

after(async () => {
  await ctx.stop();
});

test('GET /api/meals liefert die geseedeten Mahlzeiten alphabetisch', async () => {
  const res = await request(ctx.app).get('/api/meals');
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body));
  const names = res.body.map((m: any) => m.name);
  assert.ok(names.includes('Spaghetti Carbonara'));
  assert.ok(names.includes('Pfannkuchen'));
  const sorted = [...names].sort((a, b) => a.localeCompare(b, 'de'));
  assert.deepEqual(names, sorted);
});

test('GET /api/meals?search= sucht case-insensitive', async () => {
  const res = await request(ctx.app).get('/api/meals?search=SPAGHETTI');
  assert.equal(res.status, 200);
  assert.ok(res.body.some((m: any) => m.name === 'Spaghetti Carbonara'));
});

test('POST /api/meals legt eine Mahlzeit an', async () => {
  const res = await request(ctx.app).post('/api/meals').send({ name: '  Ratatouille  ' });
  assert.equal(res.status, 201);
  assert.equal(res.body.name, 'Ratatouille');
  assert.ok(res.body.id);
});

test('POST /api/meals mit Duplikat (case-insensitive) -> 409 mit ID', async () => {
  const created = await request(ctx.app).post('/api/meals').send({ name: 'Avocado Toast' });
  assert.equal(created.status, 201);

  const dup = await request(ctx.app).post('/api/meals').send({ name: 'avocado toast' });
  assert.equal(dup.status, 409);
  assert.equal(dup.body.id, created.body.id);
});

test('POST /api/meals mit leerem Namen -> 400', async () => {
  const res = await request(ctx.app).post('/api/meals').send({ name: '   ' });
  assert.equal(res.status, 400);
});

test('PATCH /api/meals/:id benennt um; Duplikat -> 409', async () => {
  const createdA = await request(ctx.app).post('/api/meals').send({ name: 'Kürbissuppe' });
  const createdB = await request(ctx.app).post('/api/meals').send({ name: 'Tomatensuppe' });

  const renamed = await request(ctx.app)
    .patch(`/api/meals/${createdA.body.id}`)
    .send({ name: 'Kürbis-Kokos-Suppe' });
  assert.equal(renamed.status, 200);
  assert.equal(renamed.body.name, 'Kürbis-Kokos-Suppe');

  const dup = await request(ctx.app)
    .patch(`/api/meals/${createdB.body.id}`)
    .send({ name: 'kürbis-kokos-suppe' });
  assert.equal(dup.status, 409);

  const missing = await request(ctx.app).patch('/api/meals/999999').send({ name: 'X' });
  assert.equal(missing.status, 404);
});

test('DELETE /api/meals/:id löscht inkl. Planungen (CASCADE)', async () => {
  const meal = await request(ctx.app).post('/api/meals').send({ name: 'Vergängliches Gericht' });
  // Mahlzeit an einem Tag planen
  await request(ctx.app).put('/api/plans/1/2026-08-17').send({ meal_id: meal.body.id });

  const del = await request(ctx.app).delete(`/api/meals/${meal.body.id}`);
  assert.equal(del.status, 204);

  const plans = await ctx.pool.query('SELECT * FROM plans');
  assert.equal(plans.rowCount, 0);

  const missing = await request(ctx.app).delete(`/api/meals/${meal.body.id}`);
  assert.equal(missing.status, 404);
});

test('GET /api/meals/stats liefert Häufigkeit, Ø/Woche und letzte Planung', async () => {
  const meal = await request(ctx.app).post('/api/meals').send({ name: 'Statistik-Gericht' });
  // zwei Planungen im Abstand von ~7 Tagen
  await request(ctx.app).put('/api/plans/0/2026-08-10').send({ meal_id: meal.body.id });
  await request(ctx.app).put('/api/plans/2/2026-08-17').send({ meal_id: meal.body.id });

  const res = await request(ctx.app).get('/api/meals/stats');
  assert.equal(res.status, 200);
  const stats = res.body.find((s: any) => s.id === meal.body.id);
  assert.ok(stats);
  assert.equal(stats.total, 2);
  assert.equal(stats.last_planned, '2026-08-17');
  assert.ok(stats.avg_per_week >= 0);
  assert.equal(typeof stats.weeks_since_last, 'number');
});

test('GET /api/meals/stats für Mahlzeit ohne Planung -> 0 Werte', async () => {
  const meal = await request(ctx.app).post('/api/meals').send({ name: 'Nie geplant' });
  const res = await request(ctx.app).get('/api/meals/stats');
  const stats = res.body.find((s: any) => s.id === meal.body.id);
  assert.equal(stats.total, 0);
  assert.equal(stats.avg_per_week, 0);
  assert.equal(stats.last_planned, null);
});
