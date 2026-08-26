import { useEffect, useMemo, useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import Autocomplete from '@mui/material/Autocomplete';
import TextField from '@mui/material/TextField';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createMeal, searchMeals } from '../../api/meals';
import type { Meal } from '../../api/types';
import { apiErrorMessage } from '../../api/client';

export interface MealPickerProps {
  open: boolean;
  title: string;
  /** Aktuell in der Zelle geplante Mahlzeit (falls vorhanden), für „Entfernen“. */
  currentMealId?: number | null;
  onClose: () => void;
  /** Liefert die gewählte Mahlzeit oder null (Entfernen). */
  onSelect: (meal: Meal | null) => void;
}

interface CreateOption extends Meal {
  create: true;
  rawName: string;
}

type Option = Meal | CreateOption;

function isCreateOption(o: Option): o is CreateOption {
  return 'create' in o && o.create === true;
}

function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export function MealPicker({ open, title, currentMealId, onClose, onSelect }: MealPickerProps) {
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const debouncedInput = useDebouncedValue(input, 250);

  const queryClient = useQueryClient();

  const { data: meals = [], isFetching } = useQuery({
    queryKey: ['meals', 'search', debouncedInput],
    queryFn: () => searchMeals(debouncedInput),
    enabled: open,
  });

  const createMutation = useMutation({
    mutationFn: (name: string) => createMeal(name),
    onSuccess: (meal) => {
      queryClient.invalidateQueries({ queryKey: ['meals'] });
      onSelect(meal);
      onClose();
    },
    onError: (err) => setError(apiErrorMessage(err)),
  });

  // Beim Öffnen zurücksetzen
  useEffect(() => {
    if (open) {
      setInput('');
      setError(null);
      createMutation.reset();
    }
  }, [open]);

  const options = useMemo<Option[]>(() => {
    const trimmed = input.trim();
    const exactExists = meals.some((m) => m.name.toLowerCase() === trimmed.toLowerCase());
    const create: Option[] =
      trimmed.length > 0 && !exactExists
        ? [{ id: -1, name: `„${trimmed}“ anlegen`, created_at: '', create: true, rawName: trimmed }]
        : [];
    return [...create, ...meals];
  }, [input, meals]);

  const handleChange = (_e: unknown, value: Option | null) => {
    if (!value) return;
    if (isCreateOption(value)) {
      createMutation.mutate(value.rawName);
      return;
    }
    setError(null);
    onSelect(value);
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle className="px-4 pt-3 text-lg font-semibold text-gray-900">{title}</DialogTitle>
      <DialogContent className="px-4 pb-2">
        <Autocomplete<Option, false, false, false>
          autoFocus
          disablePortal
          clearOnBlur={false}
          value={null}
          loading={isFetching}
          options={options}
          getOptionLabel={(o) => o.name}
          isOptionEqualToValue={(a, b) => a.id === b.id}
          onInputChange={(_e, v) => setInput(v)}
          onChange={handleChange}
          renderOption={(props, option) => (
            <li {...props}>
              {isCreateOption(option) ? (
                <span className="flex items-center gap-2 text-brand-700">
                  <AddIcon fontSize="small" />
                  {option.name}
                </span>
              ) : (
                <span>{option.name}</span>
              )}
            </li>
          )}
          renderInput={(params) => (
            <TextField
              {...params}
              autoFocus
              label="Mahlzeit suchen"
              placeholder="z. B. Bircher Müsli"
              slotProps={{
                input: {
                  ...params.slotProps.input,
                  endAdornment: (
                    <>
                      {isFetching ? <CircularProgress color="inherit" size={20} /> : null}
                      {params.slotProps.input.endAdornment}
                    </>
                  ),
                },
              }}
            />
          )}
          noOptionsText="Keine Mahlzeiten gefunden"
        />

        {error ? (
          <Typography color="error" variant="body2" className="mt-2">
            {error}
          </Typography>
        ) : null}
      </DialogContent>
      <DialogActions className="px-4 pb-3">
        {typeof currentMealId === 'number' ? (
          <Button
            color="error"
            onClick={() => {
              onSelect(null);
              onClose();
            }}
          >
            Entfernen
          </Button>
        ) : null}
        <Button onClick={onClose}>Abbrechen</Button>
      </DialogActions>
    </Dialog>
  );
}
