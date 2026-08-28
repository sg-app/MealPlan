export type Slot = 0 | 1 | 2;

/** Alle Slots in Anzeige-Reihenfolge (Frühstück, Mittag, Abend). */
export const ALL_SLOTS: Slot[] = [0, 1, 2];

export interface Meal {
  id: number;
  name: string;
  created_at: string;
}

export interface PlanEntry {
  id: number;
  meal_id: number;
  slot: Slot;
  plan_date: string;
  meal_name: string;
  /** Optionale Beilagen dieser Planung (Freitext/Tags). */
  beilagen?: string[] | null;
}

export interface MealStats {
  id: number;
  name: string;
  total: number;
  avg_per_week: number;
  last_planned: string | null;
  weeks_since_last: number | null;
}

export const SLOT_LABELS: Record<Slot, string> = {
  0: 'Frühstück',
  1: 'Mittag',
  2: 'Abend',
};
