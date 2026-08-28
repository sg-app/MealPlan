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

export interface PlanSelection {
  meal: Meal;
  beilagen: string[];
}

export interface MealPickerProps {
  open: boolean;
  title: string;
  /** Aktuell in der Zelle geplante Mahlzeit (falls vorhanden), für Vorauswahl und „Entfernen“. */
  currentMeal?: Meal | null;
  /** Aktuell geplante Beilagen (falls vorhanden). */
  currentBeilagen?: string[];
  onClose: () => void;
  /** Liefert die gewählte Mahlzeit samt Beilagen oder null (Entfernen). */
  onSelect: (selection: PlanSelection | null) => void;
}

interface CreateOption extends Meal {
  create: true;
  rawName: string;
}

type Option = Meal | CreateOption;

function isCreateOption(o: Option): o is CreateOption {
  return 'create' in o && o.create === true;
}

/** Zerlegt einen kommagetrennten Freitext in eine trim-Liste (ohne Leereinträge). */
export function parseBeilagen(text: string): string[] {
  return Array.from(
    new Set(
      text
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0),
    ),
  );
}

function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export function MealPicker({
  open,
  title,
  currentMeal = null,
  currentBeilagen = [],
  onClose,
  onSelect,
}: MealPickerProps) {
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [meal, setMeal] = useState<Meal | null>(null);
  const [beilagenText, setBeilagenText] = useState('');
  const debouncedInput = useDebouncedValue(input, 250);

  const queryClient = useQueryClient();

  const { data: meals = [], isFetching } = useQuery({
    queryKey: ['meals', 'search', debouncedInput],
    queryFn: () => searchMeals(debouncedInput),
    enabled: open,
  });

  const createMutation = useMutation({
    mutationFn: (name: string) => createMeal(name),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['meals'] });
      setMeal(created);
    },
    onError: (err) => setError(apiErrorMessage(err)),
  });

  // Beim Öffnen den Dialog aus dem aktuellen Plan-Zustand initialisieren
  useEffect(() => {
    if (open) {
      setInput('');
      setError(null);
      createMutation.reset();
      setMeal(currentMeal ?? null);
      setBeilagenText((currentBeilagen ?? []).join(', '));
    }
    // Der Zustand wird nur beim Öffnen gesetzt (Snapshot von currentMeal/currentBeilagen)
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  const selectedBeilagen = useMemo(() => parseBeilagen(beilagenText), [beilagenText]);

  // Speichern ist möglich, sobald eine Mahlzeit gewählt wurde ODER ein
  // (neuer) Name eingegeben wurde – dann wird die Mahlzeit beim Speichern angelegt.
  const canSave = Boolean(meal) || input.trim().length > 0;

  const handleSave = () => {
    setError(null);
    if (meal) {
      onSelect({ meal, beilagen: selectedBeilagen });
      onClose();
      return;
    }
    const trimmed = input.trim();
    if (!trimmed) return;
    createMutation.mutate(trimmed, {
      onSuccess: (created) => {
        onSelect({ meal: created, beilagen: selectedBeilagen });
        onClose();
      },
    });
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle className="px-4 pt-3 text-lg font-semibold text-gray-900">{title}</DialogTitle>
      <DialogContent className="px-4 pb-2">
        {meal ? (
          <div className="mb-3 flex items-center justify-between gap-2 rounded-lg bg-brand-50 px-3 py-2">
            <span className="min-w-0 truncate text-sm font-medium text-gray-900">{meal.name}</span>
            <Button size="small" onClick={() => setMeal(null)}>
              Ändern
            </Button>
          </div>
        ) : (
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
            onChange={(_e, value) => {
              if (!value) return;
              if (isCreateOption(value)) {
                createMutation.mutate(value.rawName);
                return;
              }
              setError(null);
              setMeal(value);
            }}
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
                  // Wichtig: params.slotProps vollständig übernehmen, sonst gehen
                  // htmlInput (ref/value/onChange/aria) und inputLabel (htmlFor)
                  // verloren -> MUI findet den Input nicht, kein AutoComplete.
                  ...params.slotProps,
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
        )}

        <TextField
          className="mt-3"
          fullWidth
          label="Beilagen (optional)"
          placeholder="z. B. Pommes, Salat, Reis"
          helperText="Trenne mehrere Beilagen mit Komma."
          value={beilagenText}
          onChange={(e) => setBeilagenText(e.target.value)}
        />

        {error ? (
          <Typography color="error" variant="body2" className="mt-2">
            {error}
          </Typography>
        ) : null}
      </DialogContent>
      <DialogActions className="px-4 pb-3">
        {typeof currentMeal?.id === 'number' ? (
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
        <Button variant="contained" disabled={!canSave} onClick={handleSave}>
          Speichern
        </Button>
      </DialogActions>
    </Dialog>
  );
}
