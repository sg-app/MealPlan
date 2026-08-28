/** Seed: Beispiel-Mahlzeiten. */
const SEED_MEALS = [
  'Spaghetti Carbonara',
  'Spaghetti Bolognese',
  'Schweinebraten',
  'Rigatoni al Forno',
  'Pfannkuchen',
  'Pizza',
  'Schnitzel',
  'Kartoffelauflauf',
  'Champignon- Rahmgeschnetzeltes',
  'Gebratene Nudeln',
  'Nudelauflauf',
  'Nudeln mit Pesto',
  'Rouladengeschnezeltes',
  'Big Mac Wraps',
  'Burger',
  'Wraps mit Hähnchen',
  'Cordon Bleu',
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
