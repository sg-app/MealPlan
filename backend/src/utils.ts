/** Anzahl der vollen Tage zwischen zwei Daten (kalendarisch, -umkehrung). */
export function daysBetween(from: Date, to: Date): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  const a = Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate());
  const b = Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), to.getUTCDate());
  return Math.round((b - a) / msPerDay);
}

/** Rundet auf eine Nachkommastelle. */
export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Fügt einer YYYY-MM-DD-Zeichenkette `days` Tage hinzu und gibt das Datum
 * wieder als YYYY-MM-DD (lokale Kalendertage, ohne Zeitzonen-Verschiebung).
 */
export function addDaysToDateString(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  return formatDateLocal(date);
}

/** Formatiert ein lokales Date-Objekt als YYYY-MM-DD. */
export function formatDateLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Heutiges Datum als YYYY-MM-DD (lokal). */
export function todayString(): string {
  return formatDateLocal(new Date());
}
