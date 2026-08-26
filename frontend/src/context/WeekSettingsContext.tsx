import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

const STORAGE_KEY = 'mealplan.weekStart';

export type WeekStart = 0 | 1 | 2 | 3 | 4 | 5 | 6;

interface WeekSettings {
  /** 0=Sonntag … 6=Samstag; Standard: Montag (1). */
  weekStart: WeekStart;
  setWeekStart: (day: WeekStart) => void;
}

const WeekSettingsContext = createContext<WeekSettings>({
  weekStart: 1,
  setWeekStart: () => {},
});

function readStoredWeekStart(): WeekStart {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === null) return 1;
    const num = Number(stored);
    if (Number.isInteger(num) && num >= 0 && num <= 6) return num as WeekStart;
  } catch {
    /* localStorage nicht verfügbar */
  }
  return 1;
}

export function WeekSettingsProvider({ children }: { children: ReactNode }) {
  const [weekStart, setWeekStartState] = useState<WeekStart>(readStoredWeekStart);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, String(weekStart));
    } catch {
      /* ignorieren */
    }
  }, [weekStart]);

  const setWeekStart = (day: WeekStart) => setWeekStartState(day);

  return (
    <WeekSettingsContext.Provider value={{ weekStart, setWeekStart }}>
      {children}
    </WeekSettingsContext.Provider>
  );
}

export function useWeekSettings(): WeekSettings {
  return useContext(WeekSettingsContext);
}
