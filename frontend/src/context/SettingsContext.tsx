import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Slot } from '../api/types';
import { ALL_SLOTS } from '../api/types';

const VIEW_STORAGE_KEY = 'mealplan.view';
const SLOTS_STORAGE_KEY = 'mealplan.slots';

export type WeekView = 'cards' | 'grid';

export interface ViewSettings {
  /** Anzeige der Wochenansicht: Cards (Standard) oder Grid/Tabelle. */
  view: WeekView;
  /** Aktive Slots (Frühstück/Mittag/Abend); deaktivierte werden nicht angezeigt. */
  enabledSlots: Slot[];
  setView: (view: WeekView) => void;
  setSlotEnabled: (slot: Slot, enabled: boolean) => void;
}

const DEFAULT_VIEW: WeekView = 'cards';

function readStoredView(): WeekView {
  try {
    const stored = localStorage.getItem(VIEW_STORAGE_KEY);
    if (stored === 'cards' || stored === 'grid') return stored;
  } catch {
    /* localStorage nicht verfügbar */
  }
  return DEFAULT_VIEW;
}

function readStoredSlots(): Slot[] {
  try {
    const stored = localStorage.getItem(SLOTS_STORAGE_KEY);
    if (stored === null) return [...ALL_SLOTS];
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [...ALL_SLOTS];
    const slots = Array.from(
      new Set(parsed.filter((s): s is Slot => ALL_SLOTS.includes(s as Slot))),
    );
    return slots.length > 0 ? slots : [...ALL_SLOTS];
  } catch {
    return [...ALL_SLOTS];
  }
}

const SettingsContext = createContext<ViewSettings>({
  view: DEFAULT_VIEW,
  enabledSlots: [...ALL_SLOTS],
  setView: () => {},
  setSlotEnabled: () => {},
});

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [view, setViewState] = useState<WeekView>(readStoredView);
  const [enabledSlots, setEnabledSlots] = useState<Slot[]>(readStoredSlots);

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, view);
    } catch {
      /* ignorieren */
    }
  }, [view]);

  useEffect(() => {
    try {
      localStorage.setItem(SLOTS_STORAGE_KEY, JSON.stringify(enabledSlots));
    } catch {
      /* ignorieren */
    }
  }, [enabledSlots]);

  const setView = (next: WeekView) => setViewState(next);

  const setSlotEnabled = (slot: Slot, enabled: boolean) =>
    setEnabledSlots((prev) => {
      const isEnabled = prev.includes(slot);
      if (enabled === isEnabled) return prev;
      // Mindestens ein Slot bleibt aktiv, damit die Ansicht nie leer ist.
      if (!enabled && prev.length === 1) return prev;
      return enabled ? [...prev, slot].sort() : prev.filter((s) => s !== slot);
    });

  return (
    <SettingsContext.Provider value={{ view, enabledSlots, setView, setSlotEnabled }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): ViewSettings {
  return useContext(SettingsContext);
}
