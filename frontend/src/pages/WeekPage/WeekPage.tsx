import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import { AppBar } from '../../components/AppBar/AppBar';
import { WeekGrid } from '../../components/WeekGrid/WeekGrid';
import { MealPicker } from '../../components/MealPicker/MealPicker';
import { useWeekSettings } from '../../context/WeekSettingsContext';
import { fetchWeekPlans, removePlan, setPlan } from '../../api/plans';
import type { Meal, Slot } from '../../api/types';
import { SLOT_LABELS } from '../../api/types';
import { apiErrorMessage } from '../../api/client';
import {
  addDays,
  addMonths,
  formatDateLocal,
  formatGermanDate,
  getIsoWeek,
  getWeekDays,
  parseDate,
  startOfWeek,
  todayString,
} from '../../utils/date';

interface Selection {
  slot: Slot;
  date: string;
}

export function WeekPage() {
  const { weekStart } = useWeekSettings();
  const queryClient = useQueryClient();

  const [displayStart, setDisplayStart] = useState<Date>(() => startOfWeek(new Date(), weekStart));

  const today = todayString();

  // Navigationsgrenzen: 3 Monate zurück / 1 Monat vor
  const limits = useMemo(
    () => ({
      min: startOfWeek(addMonths(parseDate(today), -3), weekStart),
      max: startOfWeek(addMonths(parseDate(today), 1), weekStart),
    }),
    [today, weekStart],
  );

  const weekStartStr = formatDateLocal(displayStart);
  const weekDays = useMemo(() => getWeekDays(weekStartStr), [weekStartStr]);
  const isoWeek = getIsoWeek(displayStart);

  const canPrevWeek = displayStart.getTime() > limits.min.getTime();
  const canNextWeek = displayStart.getTime() < limits.max.getTime();

  const {
    data: plans = [],
    isFetching,
    isError,
    error,
  } = useQuery({
    queryKey: ['plans', weekStartStr],
    queryFn: () => fetchWeekPlans(weekStartStr),
  });

  const [selection, setSelection] = useState<Selection | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedPlan = selection
    ? plans.find((p) => p.slot === selection.slot && p.plan_date === selection.date)
    : undefined;

  const invalidateWeek = () => queryClient.invalidateQueries({ queryKey: ['plans', weekStartStr] });

  const setPlanMutation = useMutation({
    mutationFn: (m: { slot: Slot; date: string; mealId: number }) =>
      setPlan(m.slot, m.date, m.mealId),
    onSuccess: () => invalidateWeek(),
    onError: (err) => setErrorMessage(apiErrorMessage(err)),
  });

  const removePlanMutation = useMutation({
    mutationFn: (m: { slot: Slot; date: string }) => removePlan(m.slot, m.date),
    onSuccess: () => invalidateWeek(),
    onError: (err) => setErrorMessage(apiErrorMessage(err)),
  });

  const handleSelect = (slot: Slot, date: string) => setSelection({ slot, date });

  const handlePick = (meal: Meal | null) => {
    if (!selection) return;
    if (meal) {
      setPlanMutation.mutate({
        slot: selection.slot,
        date: selection.date,
        mealId: meal.id,
      });
    } else {
      removePlanMutation.mutate({ slot: selection.slot, date: selection.date });
    }
  };

  return (
    <div className="flex min-h-full flex-col">
      <AppBar
        weekLabel={`KW ${isoWeek.week} / ${isoWeek.year}`}
        onPrevWeek={() => setDisplayStart((d) => addDays(d, -7))}
        onNextWeek={() => setDisplayStart((d) => addDays(d, 7))}
        onToday={() => setDisplayStart(startOfWeek(new Date(), weekStart))}
        canPrevWeek={canPrevWeek}
        canNextWeek={canNextWeek}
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
        ) : (
          <WeekGrid weekDays={weekDays} plans={plans} today={today} onSelect={handleSelect} />
        )}
      </main>

      <MealPicker
        open={Boolean(selection)}
        title={
          selection ? `${SLOT_LABELS[selection.slot]} · ${formatGermanDate(selection.date)}` : ''
        }
        currentMealId={selectedPlan?.meal_id ?? null}
        onClose={() => setSelection(null)}
        onSelect={handlePick}
      />
    </div>
  );
}
