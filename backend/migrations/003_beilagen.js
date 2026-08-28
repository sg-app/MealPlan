/** Optionale Beilagen je geplanter Mahlzeit (Freitext-Liste). */
export const up = (pgm) => {
  pgm.addColumns('plans', {
    beilagen: { type: 'text[]' },
  });
};

export const down = (pgm) => {
  pgm.dropColumns('plans', ['beilagen']);
};
