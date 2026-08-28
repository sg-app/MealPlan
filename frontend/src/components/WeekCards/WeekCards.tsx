import type { PlanEntry, Slot } from '../../api/types';
import { ALL_SLOTS, SLOT_LABELS } from '../../api/types';
import { WEEKDAY_FULL, formatGermanDate } from '../../utils/date';

export interface WeekCardsProps {
  /** 7 YYYY-MM-DD-Daten der Woche (Montag…Sonntag bzw. konfigurierter Start). */
  weekDays: string[];
  plans: PlanEntry[];
  /** Heutiges Datum YYYY-MM-DD (für Hervorhebung). */
  today: string;
  /** Anzuzeigende Slots (z. B. ohne Frühstück). Standard: alle. */
  slots?: Slot[];
  onSelect: (slot: Slot, date: string) => void;
}

export function WeekCards({ weekDays, plans, today, slots = ALL_SLOTS, onSelect }: WeekCardsProps) {
  const planMap = new Map<string, PlanEntry>();
  for (const p of plans) {
    planMap.set(`${p.slot}|${p.plan_date}`, p);
  }

  return (
    <div className="space-y-3" data-testid="week-cards">
      {weekDays.map((date) => {
        const isToday = date === today;
        const weekday = WEEKDAY_FULL[new Date(`${date}T00:00:00`).getDay()];

        return (
          <section
            key={date}
            data-testid="week-card"
            data-date={date}
            data-today={isToday}
            className={`overflow-hidden rounded-xl bg-white shadow-sm ${
              isToday ? 'border-2 border-brand-500 shadow-md' : 'border border-gray-200'
            }`}
          >
            {/* Kopfzeile der Card: Wochentag, Datum und ggf. „Heute"-Badge */}
            <header
              className={`flex items-center justify-between gap-2 px-4 py-2.5 ${
                isToday ? 'bg-brand-50' : 'bg-gray-50'
              }`}
            >
              <span
                className={`text-sm font-semibold ${isToday ? 'text-brand-800' : 'text-gray-800'}`}
              >
                {weekday}
              </span>
              <span className={`text-sm ${isToday ? 'text-brand-700' : 'text-gray-500'}`}>
                {formatGermanDate(date)}
              </span>
              {isToday ? (
                <span className="rounded-full bg-brand-700 px-2.5 py-0.5 text-xs font-semibold text-white">
                  Heute
                </span>
              ) : null}
            </header>

            {/* Mahlzeiten untereinander: Frühstück / Mittag / Abend */}
            <div className="divide-y divide-gray-100">
              {slots.map((slot) => {
                const plan = planMap.get(`${slot}|${date}`);
                return (
                  <button
                    key={slot}
                    type="button"
                    aria-label={`${SLOT_LABELS[slot]} ${formatGermanDate(date)}`}
                    onClick={() => onSelect(slot, date)}
                    className="flex min-h-[52px] w-full items-center gap-3 px-4 py-2 text-left transition-colors active:bg-brand-50"
                  >
                    <span className="w-24 shrink-0 text-sm font-medium text-gray-500">
                      {SLOT_LABELS[slot]}
                    </span>
                    {plan ? (
                      <span className="flex min-w-0 flex-1 items-center gap-2">
                        <span className="flex min-w-0 flex-col">
                          <span className="truncate text-sm font-medium text-gray-900">
                            {plan.meal_name}
                          </span>
                          {plan.beilagen?.length ? (
                            <span className="truncate text-xs text-gray-400">
                              {plan.beilagen.join(' · ')}
                            </span>
                          ) : null}
                        </span>
                        <span className="text-xs text-brand-600">✔</span>
                      </span>
                    ) : (
                      <span className="text-lg leading-none text-gray-300">+</span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
