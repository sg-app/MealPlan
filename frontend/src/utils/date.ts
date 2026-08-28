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

/** Liefert die 7 YYYY-MM-DD-Daten der Woche ab `weekStart`. */
export function getWeekDays(weekStart: string): string[] {
  return Array.from({ length: 7 }, (_, i) => formatDateLocal(addDays(parseDate(weekStart), i)));
}

/** Deutsch: 19.08.2026 */
export function formatGermanDate(dateStr: string): string {
  const d = parseDate(dateStr);
  return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;
}

/**
 * Kompakte deutsche Datums-Spanne, z. B.:
 * - gleicher Monat/Jahr:          "19. – 25.8.2026"
 * - gleiches Jahr, anderer Monat: "29.8. – 4.9.2026"
 * - anderes Jahr:                 "28.12.2025 – 3.1.2026"
 */
export function formatDateRange(startStr: string, endStr: string): string {
  const start = parseDate(startStr);
  const end = parseDate(endStr);
  const startDay = start.getDate();
  const endDay = end.getDate();

  if (start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth()) {
    return `${startDay}. – ${endDay}.${end.getMonth() + 1}.${end.getFullYear()}`;
  }
  if (start.getFullYear() === end.getFullYear()) {
    return `${startDay}.${start.getMonth() + 1}. – ${endDay}.${end.getMonth() + 1}.${end.getFullYear()}`;
  }
  return `${formatGermanDate(startStr)} – ${formatGermanDate(endStr)}`;
}

export function compareDates(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function todayString(): string {
  return formatDateLocal(new Date());
}
