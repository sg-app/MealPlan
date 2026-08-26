import { describe, it, expect } from 'vitest';
import {
  addDays,
  addMonths,
  formatDateLocal,
  getIsoWeek,
  getWeekDays,
  parseDate,
  startOfWeek,
} from '../utils/date';

describe('Datums-Logik (Wochenplan)', () => {
  it('startOfWeek liefert den Montag der Woche', () => {
    // 2026-08-19 ist ein Mittwoch -> Montag ist 2026-08-17
    const wed = parseDate('2026-08-19');
    expect(formatDateLocal(startOfWeek(wed, 1))).toBe('2026-08-17');
  });

  it('startOfWeek respektiert eine abweichende Wochenstart-Konfiguration', () => {
    // Sonntag (0) als Wochenstart: ab 2026-08-19 -> 2026-08-16
    const wed = parseDate('2026-08-19');
    expect(formatDateLocal(startOfWeek(wed, 0))).toBe('2026-08-16');
  });

  it('startOfWeek ist idempotent auf dem Wochenstart-Tag', () => {
    const monday = parseDate('2026-08-17');
    expect(formatDateLocal(startOfWeek(monday, 1))).toBe('2026-08-17');
  });

  it('getWeekDays liefert 7 aufeinanderfolgende Tage ab dem Start', () => {
    const days = getWeekDays('2026-08-17');
    expect(days).toHaveLength(7);
    expect(days[0]).toBe('2026-08-17');
    expect(days[6]).toBe('2026-08-23');
  });

  it('getIsoWeek liefert korrekte KW/Jahr', () => {
    expect(getIsoWeek(parseDate('2026-08-19'))).toEqual({ week: 34, year: 2026 });
    // Jahreswechsel
    expect(getIsoWeek(parseDate('2027-01-01'))).toEqual({ week: 53, year: 2026 });
  });

  it('addDays / addMonths funktionieren über Monats-/Jahresgrenzen', () => {
    expect(formatDateLocal(addDays(parseDate('2026-08-31'), 1))).toBe('2026-09-01');
    expect(formatDateLocal(addMonths(parseDate('2026-05-31'), 1))).toBe('2026-06-30');
    expect(formatDateLocal(addMonths(parseDate('2026-01-15'), -1))).toBe('2025-12-15');
  });

  it('addDays ±7 navigiert Wochen', () => {
    expect(formatDateLocal(addDays(parseDate('2026-08-17'), -7))).toBe('2026-08-10');
    expect(formatDateLocal(addDays(parseDate('2026-08-17'), 7))).toBe('2026-08-24');
  });
});
