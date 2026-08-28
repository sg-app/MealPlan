import { describe, it, expect } from 'vitest';
import {
  addDays,
  addMonths,
  formatDateLocal,
  formatDateRange,
  getWeekDays,
  parseDate,
} from '../utils/date';

describe('Datums-Logik (Tagesfenster)', () => {
  it('getWeekDays liefert 7 aufeinanderfolgende Tage ab dem Start', () => {
    const days = getWeekDays('2026-08-17');
    expect(days).toHaveLength(7);
    expect(days[0]).toBe('2026-08-17');
    expect(days[6]).toBe('2026-08-23');
  });

  it('addDays / addMonths funktionieren über Monats-/Jahresgrenzen', () => {
    expect(formatDateLocal(addDays(parseDate('2026-08-31'), 1))).toBe('2026-09-01');
    expect(formatDateLocal(addMonths(parseDate('2026-05-31'), 1))).toBe('2026-06-30');
    expect(formatDateLocal(addMonths(parseDate('2026-01-15'), -1))).toBe('2025-12-15');
  });

  it('addDays verschiebt um die angegebene Anzahl Tage', () => {
    expect(formatDateLocal(addDays(parseDate('2026-08-17'), -7))).toBe('2026-08-10');
    expect(formatDateLocal(addDays(parseDate('2026-08-17'), 7))).toBe('2026-08-24');
  });
});

describe('formatDateRange', () => {
  it('kürzt bei gleichem Monat/Jahr', () => {
    expect(formatDateRange('2026-08-19', '2026-08-25')).toBe('19. – 25.8.2026');
  });

  it('zeigt beide Monate bei gleichem Jahr', () => {
    expect(formatDateRange('2026-08-29', '2026-09-04')).toBe('29.8. – 4.9.2026');
  });

  it('zeigt volle Daten über die Jahresgrenze', () => {
    expect(formatDateRange('2025-12-28', '2026-01-03')).toBe('28.12.2025 – 3.1.2026');
  });
});
