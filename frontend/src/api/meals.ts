import { api } from './client';
import type { Meal, MealStats } from './types';

export function searchMeals(term: string, limit = 50): Promise<Meal[]> {
  return api.get<Meal[]>('/meals', { params: { search: term, limit } }).then((r) => r.data);
}

export function createMeal(name: string): Promise<Meal> {
  return api.post<Meal>('/meals', { name }).then((r) => r.data);
}

export function renameMeal(id: number, name: string): Promise<Meal> {
  return api.patch<Meal>(`/meals/${id}`, { name }).then((r) => r.data);
}

export function deleteMeal(id: number): Promise<void> {
  return api.delete(`/meals/${id}`).then(() => undefined);
}

export function fetchStats(): Promise<MealStats[]> {
  return api.get<MealStats[]>('/meals/stats').then((r) => r.data);
}
