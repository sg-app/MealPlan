/** Seed: Beispiel-Mahlzeiten. */
const SEED_MEALS = [
  'Bircher Müsli',
  'Spaghetti Bolognese',
  'Ofengemüse mit Reis',
  'Chili sin Carne',
  'Pfannkuchen',
];

export const up = async (pgm) => {
  for (const name of SEED_MEALS) {
    await pgm.db.query('INSERT INTO mealz (name) VALUES ($1) ON CONFLICT DO NOTHING', [name]);
  }
};

export const down = async (pgm) => {
  for (const name of SEED_MEALS) {
    await pgm.db.query('DELETE FROM mealz WHERE LOWER(name) = LOWER($1)', [name]);
  }
};
