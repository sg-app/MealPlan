/** Mahlzeiten + Wochenplan (Initial). */
export const up = (pgm) => {
  pgm.createTable('mealz', {
    id: 'id',
    name: { type: 'varchar(300)', notNull: true },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
  });
  pgm.createIndex('mealz', ['name'], { name: 'mealz_name_uidx', unique: true });
  // Case-insensitive Eindeutigkeit
  pgm.sql('CREATE UNIQUE INDEX mealz_name_lower_uidx ON mealz (LOWER(name));');

  pgm.createTable('plans', {
    id: 'id',
    meal_id: {
      type: 'integer',
      notNull: true,
      references: 'mealz',
      onDelete: 'CASCADE',
    },
    slot: { type: 'smallint', notNull: true, check: 'slot BETWEEN 0 AND 2' },
    plan_date: { type: 'date', notNull: true },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
  });
  pgm.createConstraint('plans', 'plans_slot_plan_date_uidx', {
    unique: ['slot', 'plan_date'],
  });
  pgm.createIndex('plans', ['plan_date'], { name: 'plans_plan_date_idx' });
};

export const down = (pgm) => {
  pgm.dropTable('plans');
  pgm.dropTable('mealz');
};
