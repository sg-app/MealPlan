import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createTestContext, type TestContext } from './helpers.js';

let ctx: TestContext;
let mealId: number;

before(async () => {
  ctx = await createTestContext();
  const meal = await request(ctx.app).post('/api/meals').send({ name: 'Plan-Gericht' });
  mealId = meal.body.id;
});

after(async () => {
  await ctx.stop();
});

test('PUT /api/plans/:slot/:date legt einen Eintrag an', async () => {
  const res = await request(ctx.app).put('/api/plans/1/2026-08-19').send({ meal_id: mealId });
  assert.equal(res.status, 200);
  assert.equal(res.body.meal_id, mealId);
  assert.equal(res.body.slot, 1);
  assert.equal(res.body.plan_date, '2026-08-19');
});

test('PUT /api/plans/:slot/:date aktualisiert einen vorhandenen Eintrag (upsert)', async () => {
  const other = await request(ctx.app).post('/api/meals').send({ name: 'Anderes Gericht' });
  const res = await request(ctx.app)
    .put('/api/plans/1/2026-08-19')
    .send({ meal_id: other.body.id });
  assert.equal(res.status, 200);
  assert.equal(res.body.meal_id, other.body.id);

  const count = await ctx.pool.query(
    "SELECT COUNT(*)::int AS c FROM plans WHERE slot = 1 AND plan_date = '2026-08-19'",
  );
  assert.equal(count.rows[0].c, 1);
});

test('GET /api/plans?week_start liefert nur Einträge der Woche (Montag-Sonntag)', async () => {
  // Montag der Woche vom 2026-08-19 ist 2026-08-17
  const res = await request(ctx.app).get('/api/plans?week_start=2026-08-17');
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body));
  assert.ok(res.body.some((p: any) => p.plan_date === '2026-08-19' && p.slot === 1));

  // Einträge außerhalb der Woche dürfen nicht erscheinen
  await request(ctx.app).put('/api/plans/0/2026-08-24').send({ meal_id: mealId });
  const outside = await request(ctx.app).get('/api/plans?week_start=2026-08-17');
  assert.ok(!outside.body.some((p: any) => p.plan_date === '2026-08-24'));
});

test('GET /api/plans ohne week_start liefert Einträge der aktuellen Woche', async () => {
  const res = await request(ctx.app).get('/api/plans');
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body));
});

test('PUT /api/plans mit unbekannter Mahlzeit -> 404', async () => {
  const res = await request(ctx.app).put('/api/plans/0/2026-08-20').send({ meal_id: 999999 });
  assert.equal(res.status, 404);
});

test('PUT /api/plans mit ungültigem Slot -> 400', async () => {
  const res = await request(ctx.app).put('/api/plans/5/2026-08-20').send({ meal_id: mealId });
  assert.equal(res.status, 400);
});

test('PUT /api/plans mit ungültigem Datum -> 400', async () => {
  const res = await request(ctx.app).put('/api/plans/0/20-08-2026').send({ meal_id: mealId });
  assert.equal(res.status, 400);
});

test('PUT /api/plans speichert und liefert optionale Beilagen', async () => {
  const res = await request(ctx.app)
    .put('/api/plans/1/2026-08-22')
    .send({ meal_id: mealId, beilagen: ['Pommes', 'Salat'] });
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body.beilagen));
  assert.deepEqual(res.body.beilagen, ['Pommes', 'Salat']);

  const week = await request(ctx.app).get('/api/plans?week_start=2026-08-17');
  const entry = week.body.find((p: any) => p.slot === 1 && p.plan_date === '2026-08-22');
  assert.ok(entry);
  assert.deepEqual(entry.beilagen, ['Pommes', 'Salat']);
});

test('PUT /api/plans mit leerer Beilage -> 400', async () => {
  const res = await request(ctx.app)
    .put('/api/plans/1/2026-08-23')
    .send({ meal_id: mealId, beilagen: [''] });
  assert.equal(res.status, 400);
});

test('DELETE /api/plans/:slot/:date entfernt einen Eintrag (204); erneut -> 404', async () => {
  await request(ctx.app).put('/api/plans/2/2026-08-21').send({ meal_id: mealId });

  const del = await request(ctx.app).delete('/api/plans/2/2026-08-21');
  assert.equal(del.status, 204);

  const again = await request(ctx.app).delete('/api/plans/2/2026-08-21');
  assert.equal(again.status, 404);

  const after = await ctx.pool.query(
    "SELECT * FROM plans WHERE slot = 2 AND plan_date = '2026-08-21'",
  );
  assert.equal(after.rowCount, 0);
});
