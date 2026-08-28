import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import { AppBar } from '../../components/AppBar/AppBar';
import { WeekCards } from '../../components/WeekCards/WeekCards';
import { WeekGrid } from '../../components/WeekGrid/WeekGrid';
import { MealPicker, type PlanSelection } from '../../components/MealPicker/MealPicker';
import { useSettings } from '../../context/SettingsContext';
import { fetchWeekPlans, removePlan, setPlan } from '../../api/plans';
import type { Slot } from '../../api/types';
import { SLOT_LABELS } from '../../api/types';
import { apiErrorMessage } from '../../api/client';
import {
  addDays,
  addMonths,
  formatDateLocal,
  formatDateRange,
  formatGermanDate,
  getWeekDays,
  parseDate,
  todayString,
} from '../../utils/date';

interface Selection {
  slot: Slot;
  date: string;
}

export function WeekPage() {
  const { view, enabledSlots } = useSettings();
  const queryClient = useQueryClient();

  const today = todayString();

  // Anzeige: Der heutige Tag ist der Start des 7-Tage-Fensters (heute … heute+6).
  const [displayStart, setDisplayStart] = useState<Date>(() => parseDate(today));

  // Navigationsgrenzen: 3 Monate zurück / 1 Monat vor (bezogen auf heute)
  const limits = useMemo(
    () => ({
      min: addMonths(parseDate(today), -3),
      max: addMonths(parseDate(today), 1),
    }),
    [today],
  );

  const startStr = formatDateLocal(displayStart);
  const weekDays = useMemo(() => getWeekDays(startStr), [startStr]);
  const endStr = weekDays[6];

  const canPrev = displayStart.getTime() > limits.min.getTime();
  const canNext = displayStart.getTime() < limits.max.getTime();

  const {
    data: plans = [],
    isFetching,
    isError,
    error,
  } = useQuery({
    queryKey: ['plans', startStr],
    queryFn: () => fetchWeekPlans(startStr),
  });

  const [selection, setSelection] = useState<Selection | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedPlan = selection
    ? plans.find((p) => p.slot === selection.slot && p.plan_date === selection.date)
    : undefined;

  const invalidateWeek = () => queryClient.invalidateQueries({ queryKey: ['plans', startStr] });

  const setPlanMutation = useMutation({
    mutationFn: (m: { slot: Slot; date: string; mealId: number; beilagen: string[] }) =>
      setPlan(m.slot, m.date, m.mealId, m.beilagen),
    onSuccess: () => invalidateWeek(),
    onError: (err) => setErrorMessage(apiErrorMessage(err)),
  });

  const removePlanMutation = useMutation({
    mutationFn: (m: { slot: Slot; date: string }) => removePlan(m.slot, m.date),
    onSuccess: () => invalidateWeek(),
    onError: (err) => setErrorMessage(apiErrorMessage(err)),
  });

  const handleSelect = (slot: Slot, date: string) => setSelection({ slot, date });

  const handlePick = (sel: PlanSelection | null) => {
    if (!selection) return;
    if (sel) {
      setPlanMutation.mutate({
        slot: selection.slot,
        date: selection.date,
        mealId: sel.meal.id,
        beilagen: sel.beilagen,
      });
    } else {
      removePlanMutation.mutate({ slot: selection.slot, date: selection.date });
    }
  };

  return (
    <div className="flex min-h-full flex-col">
      <AppBar
        label={formatDateRange(startStr, endStr)}
        onPrev={() => setDisplayStart((d) => addDays(d, -1))}
        onNext={() => setDisplayStart((d) => addDays(d, 1))}
        onToday={() => setDisplayStart(parseDate(today))}
        canPrev={canPrev}
        canNext={canNext}
      />

      <main className="flex-1 space-y-3 p-3">
        {errorMessage ? (
          <Alert severity="error" onClose={() => setErrorMessage(null)}>
            {errorMessage}
          </Alert>
        ) : null}

        {isError ? (
          <Alert severity="error">
            Woche konnte nicht geladen werden: {apiErrorMessage(error)}
          </Alert>
        ) : null}

        {isFetching && !plans.length ? (
          <div className="flex justify-center py-10">
            <CircularProgress />
          </div>
        ) : view === 'grid' ? (
          <WeekGrid
            weekDays={weekDays}
            plans={plans}
            today={today}
            slots={enabledSlots}
            onSelect={handleSelect}
          />
        ) : (
          <WeekCards
            weekDays={weekDays}
            plans={plans}
            today={today}
            slots={enabledSlots}
            onSelect={handleSelect}
          />
        )}
      </main>

      <MealPicker
        open={Boolean(selection)}
        title={
          selection ? `${SLOT_LABELS[selection.slot]} · ${formatGermanDate(selection.date)}` : ''
        }
        currentMeal={
          selectedPlan
            ? { id: selectedPlan.meal_id, name: selectedPlan.meal_name, created_at: '' }
            : null
        }
        currentBeilagen={selectedPlan?.beilagen ?? []}
        onClose={() => setSelection(null)}
        onSelect={handlePick}
      />
    </div>
  );
}
