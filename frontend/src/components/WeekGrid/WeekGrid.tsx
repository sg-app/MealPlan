import { Fragment } from 'react';
import type { PlanEntry, Slot } from '../../api/types';
import { ALL_SLOTS, SLOT_LABELS } from '../../api/types';
import { WEEKDAY_NAMES, formatGermanDate } from '../../utils/date';

export interface WeekGridProps {
  /** 7 YYYY-MM-DD-Daten der Woche (Montag…Sonntag bzw. konfigurierter Start). */
  weekDays: string[];
  plans: PlanEntry[];
  /** Heutiges Datum YYYY-MM-DD (für Hervorhebung). */
  today: string;
  /** Anzuzeigende Slots (z. B. ohne Frühstück). Standard: alle. */
  slots?: Slot[];
  onSelect: (slot: Slot, date: string) => void;
}

export function WeekGrid({ weekDays, plans, today, slots = ALL_SLOTS, onSelect }: WeekGridProps) {
  const planMap = new Map<string, PlanEntry>();
  for (const p of plans) {
    planMap.set(`${p.slot}|${p.plan_date}`, p);
  }

  return (
    <div className="overflow-x-auto rounded-xl bg-white shadow-sm" data-testid="week-grid">
      <div
        className="grid min-w-[380px] gap-px bg-gray-200"
        style={{ gridTemplateColumns: `4.5rem repeat(${slots.length}, minmax(5.8rem, 1fr))` }}
      >
        {/* Kopfzeile: leere Label-Zelle + je eine Spalte pro Slot */}
        <div className="flex flex-col items-center justify-center bg-gray-50 px-1 py-2" />
        {slots.map((slot) => (
          <div
            key={slot}
            className="flex items-center justify-center bg-gray-50 px-1 py-2 text-center text-xs font-semibold text-gray-700 sm:text-sm"
          >
            {SLOT_LABELS[slot]}
          </div>
        ))}

        {/* Wochentag-Zeilen, je eine Zelle pro Slot */}
        {weekDays.map((date) => {
          const isToday = date === today;
          return (
            <Fragment key={date}>
              <div
                data-testid="week-grid-day"
                data-date={date}
                data-today={isToday}
                className={`flex flex-col items-center justify-center bg-gray-50 px-1 py-2 ${
                  isToday ? 'bg-brand-100' : ''
                }`}
              >
                <span
                  className={`text-sm font-semibold ${isToday ? 'text-brand-900' : 'text-gray-700'}`}
                >
                  {WEEKDAY_NAMES[new Date(`${date}T00:00:00`).getDay()]}
                </span>
                <span className={`text-xs ${isToday ? 'text-brand-700' : 'text-gray-500'}`}>
                  {formatGermanDate(date)}
                </span>
              </div>
              {slots.map((slot) => {
                const plan = planMap.get(`${slot}|${date}`);
                return (
                  <button
                    key={slot}
                    type="button"
                    aria-label={`${SLOT_LABELS[slot]} ${formatGermanDate(date)}`}
                    onClick={() => onSelect(slot, date)}
                    className={`flex min-h-[56px] w-full flex-col items-start justify-center gap-0.5 bg-white px-2 py-1.5 text-left transition-colors active:bg-brand-50 ${
                      isToday ? 'bg-brand-50/60' : ''
                    }`}
                  >
                    {plan ? (
                      <>
                        <span className="line-clamp-2 text-sm font-medium text-gray-900">
                          {plan.meal_name}
                        </span>
                        {plan.beilagen?.length ? (
                          <span className="line-clamp-1 text-[11px] leading-tight text-gray-400">
                            {plan.beilagen.join(' · ')}
                          </span>
                        ) : null}
                        <span className="text-xs text-brand-600">✔</span>
                      </>
                    ) : (
                      <span className="text-lg text-gray-300">+</span>
                    )}
                  </button>
                );
              })}
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}
