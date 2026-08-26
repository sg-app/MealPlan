import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import IconButton from '@mui/material/IconButton';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { deleteMeal, fetchStats, renameMeal } from '../../api/meals';
import type { MealStats } from '../../api/types';
import { apiErrorMessage } from '../../api/client';
import { formatGermanDate } from '../../utils/date';
import logo from '../../assets/logo.svg';

function lastPlannedLabel(s: MealStats): string {
  if (!s.last_planned) return 'noch nie geplant';
  const date = formatGermanDate(s.last_planned);
  const weeks = s.weeks_since_last ?? 0;
  if (weeks <= 0) return date;
  return `${date} (vor ${weeks} Wo.)`;
}

export function StatsPage() {
  const queryClient = useQueryClient();
  const [renameTarget, setRenameTarget] = useState<MealStats | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MealStats | null>(null);
  const [newName, setNewName] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    data: stats = [],
    isFetching,
    isError,
    error,
  } = useQuery({
    queryKey: ['meals', 'stats'],
    queryFn: fetchStats,
  });

  const sorted = useMemo(() => {
    return [...stats].sort((a, b) => {
      const wa = a.weeks_since_last ?? Infinity;
      const wb = b.weeks_since_last ?? Infinity;
      if (wa !== wb) return wb - wa; // am längsten nicht geplant zuerst
      return a.name.localeCompare(b.name, 'de');
    });
  }, [stats]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['meals', 'stats'] });
    queryClient.invalidateQueries({ queryKey: ['plans'] });
  };

  const renameMutation = useMutation({
    mutationFn: (m: { id: number; name: string }) => renameMeal(m.id, m.name),
    onSuccess: () => {
      invalidate();
      setRenameTarget(null);
    },
    onError: (err) => setErrorMessage(apiErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteMeal(id),
    onSuccess: () => {
      invalidate();
      setDeleteTarget(null);
    },
    onError: (err) => setErrorMessage(apiErrorMessage(err)),
  });

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-10 flex items-center gap-2 bg-brand-700 px-3 py-2.5 text-white shadow-md">
        <img src={logo} alt="MealPlan-Logo" className="h-9 w-9" />
        <div className="flex flex-col leading-tight">
          <Typography variant="h6" component="span" className="text-lg font-bold leading-none">
            Statistik
          </Typography>
          <Typography component="span" className="text-xs text-brand-100">
            Alle Mahlzeiten
          </Typography>
        </div>
      </header>

      <main className="flex-1 p-3">
        {errorMessage ? (
          <Alert severity="error" onClose={() => setErrorMessage(null)} className="mb-3">
            {errorMessage}
          </Alert>
        ) : null}

        {isError ? (
          <Alert severity="error">
            Statistik konnte nicht geladen werden: {apiErrorMessage(error)}
          </Alert>
        ) : null}

        {isFetching && !stats.length ? (
          <div className="flex justify-center py-10">
            <CircularProgress />
          </div>
        ) : (
          <List disablePadding className="space-y-2">
            {sorted.map((s) => (
              <ListItem
                key={s.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-white p-3 shadow-sm"
                divider={false}
              >
                <div className="min-w-0">
                  <Typography className="truncate font-medium text-gray-900">{s.name}</Typography>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-gray-500">
                    <span>
                      <strong className="text-gray-700">∑ {s.total}</strong> × geplant
                    </span>
                    <span>Ø {s.avg_per_week}/Woche</span>
                    <span className="min-w-0">Letzte: {lastPlannedLabel(s)}</span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center">
                  <IconButton
                    aria-label={`${s.name} umbenennen`}
                    size="small"
                    onClick={() => {
                      setNewName(s.name);
                      setRenameTarget(s);
                    }}
                  >
                    <EditIcon fontSize="small" className="text-gray-500" />
                  </IconButton>
                  <IconButton
                    aria-label={`${s.name} löschen`}
                    size="small"
                    color="error"
                    onClick={() => setDeleteTarget(s)}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </div>
              </ListItem>
            ))}
          </List>
        )}
      </main>

      {/*__DIALOGS__*/}

      {/* Umbenennen-Dialog */}
      <Dialog
        open={Boolean(renameTarget)}
        onClose={() => setRenameTarget(null)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Mahlzeit umbenennen</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            label="Name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="mt-2"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRenameTarget(null)}>Abbrechen</Button>
          <Button
            disabled={!renameTarget || !newName.trim()}
            onClick={() =>
              renameTarget && renameMutation.mutate({ id: renameTarget.id, name: newName.trim() })
            }
          >
            Speichern
          </Button>
        </DialogActions>
      </Dialog>

      {/* Löschen-Bestätigung */}
      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Mahlzeit löschen?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" className="text-gray-700">
            „{deleteTarget?.name}“ wird dauerhaft gelöscht. Auch zugehörige Planungen werden
            entfernt.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Abbrechen</Button>
          <Button
            color="error"
            onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
          >
            Löschen
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
