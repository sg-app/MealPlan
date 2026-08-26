export const WEEKDAY_NAMES = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
export const WEEKDAY_FULL = [
  'Sonntag',
  'Montag',
  'Dienstag',
  'Mittwoch',
  'Donnerstag',
  'Freitag',
  'Samstag',
];

export interface IsoWeek {
  week: number;
  year: number;
}

/** Lokales Date -> YYYY-MM-DD (ohne Zeitzonen-Verschiebung). */
export function formatDateLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** YYYY-MM-DD -> lokales Date. */
export function parseDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function addMonths(date: Date, months: number): Date {
  const copy = new Date(date);
  const sourceDay = copy.getDate();
  // Auf den Monatsbeginn springen, um Überlauf (z. B. 31 -> Feb) zu vermeiden,
  // dann den Tag auf den maximal gültigen Wert des Zieimonats begrenzen.
  copy.setDate(1);
  copy.setMonth(copy.getMonth() + months);
  const lastDay = new Date(copy.getFullYear(), copy.getMonth() + 1, 0).getDate();
  copy.setDate(Math.min(sourceDay, lastDay));
  return copy;
}

/**
 * Berechnet den Start der Woche, die `date` enthält.
 * `weekStart`: 0=Sonntag … 6=Samstag (Standard: Montag = 1).
 */
export function startOfWeek(date: Date, weekStart = 1): Date {
  const day = date.getDay(); // 0=Sonntag
  const diff = (day - weekStart + 7) % 7;
  return addDays(date, -diff);
}

/** ISO-Wochennummer (KW) und -Jahr. */
export function getIsoWeek(date: Date): IsoWeek {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return { week, year: d.getUTCFullYear() };
}

/** Liefert die 7 YYYY-MM-DD-Daten der Woche ab `weekStart`. */
export function getWeekDays(weekStart: string): string[] {
  return Array.from({ length: 7 }, (_, i) => formatDateLocal(addDays(parseDate(weekStart), i)));
}

/** Deutsch: 19.08.2026 */
export function formatGermanDate(dateStr: string): string {
  const d = parseDate(dateStr);
  return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;
}

export function compareDates(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function todayString(): string {
  return formatDateLocal(new Date());
}
