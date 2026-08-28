import { api } from './client';
import type { PlanEntry, Slot } from './types';

export function fetchWeekPlans(weekStart: string): Promise<PlanEntry[]> {
  return api.get<PlanEntry[]>('/plans', { params: { week_start: weekStart } }).then((r) => r.data);
}

export function setPlan(
  slot: Slot,
  date: string,
  mealId: number,
  beilagen: string[] = [],
): Promise<PlanEntry> {
  return api
    .put<PlanEntry>(`/plans/${slot}/${date}`, { meal_id: mealId, beilagen })
    .then((r) => r.data);
}

export function removePlan(slot: Slot, date: string): Promise<void> {
  return api.delete(`/plans/${slot}/${date}`).then(() => undefined);
}
