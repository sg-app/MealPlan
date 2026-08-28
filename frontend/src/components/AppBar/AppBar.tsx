import { useState } from 'react';
import AppBarBase from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormGroup from '@mui/material/FormGroup';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import SettingsIcon from '@mui/icons-material/Settings';
import { ALL_SLOTS, SLOT_LABELS } from '../../api/types';
import { useSettings, type WeekView } from '../../context/SettingsContext';
import logo from '../../assets/logo.svg';

export interface AppBarProps {
  /** Anzeigequalifier wie "19. – 25.8.2026". */
  label: string;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  canPrev: boolean;
  canNext: boolean;
}

export function AppBar({ label, onPrev, onNext, onToday, canPrev, canNext }: AppBarProps) {
  const { view, enabledSlots, setView, setSlotEnabled } = useSettings();
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <AppBarBase position="sticky" className="bg-brand-700 text-white shadow-md" elevation={0}>
      <Toolbar className="min-h-14 gap-1 px-3">
        <img src={logo} alt="MealPlan-Logo" className="mr-1 h-9 w-9" />

        <div className="flex flex-col leading-tight">
          <Typography
            variant="h6"
            component="span"
            className="font-bold text-white text-lg leading-none"
          >
            MealPlan
          </Typography>
          <Typography component="span" className="text-xs text-brand-100">
            {label}
          </Typography>
        </div>

        <div className="ml-auto flex items-center gap-0.5">
          <Tooltip title="Einen Tag zurück">
            <span>
              <IconButton
                aria-label="Einen Tag zurück"
                color="inherit"
                disabled={!canPrev}
                onClick={onPrev}
                className="text-white"
              >
                <ChevronLeftIcon />
              </IconButton>
            </span>
          </Tooltip>

          <Tooltip title="Heute">
            <span>
              <IconButton
                aria-label="Heute"
                color="inherit"
                onClick={onToday}
                className="text-white"
              >
                <CalendarTodayIcon />
              </IconButton>
            </span>
          </Tooltip>

          <Tooltip title="Einen Tag vor">
            <span>
              <IconButton
                aria-label="Einen Tag vor"
                color="inherit"
                disabled={!canNext}
                onClick={onNext}
                className="text-white"
              >
                <ChevronRightIcon />
              </IconButton>
            </span>
          </Tooltip>

          <Tooltip title="Einstellungen">
            <IconButton
              aria-label="Einstellungen"
              color="inherit"
              className="text-white"
              onClick={() => setSettingsOpen(true)}
            >
              <SettingsIcon />
            </IconButton>
          </Tooltip>
        </div>
      </Toolbar>

      {/* Einstellungen: Ansicht (Cards/Grid) und sichtbare Slots – im Browser gespeichert */}
      <Dialog open={settingsOpen} onClose={() => setSettingsOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Einstellungen</DialogTitle>
        <DialogContent>
          <Typography variant="subtitle2" className="mb-1 text-gray-700">
            Ansicht
          </Typography>
          <RadioGroup
            row
            aria-label="Ansicht"
            value={view}
            onChange={(e) => setView(e.target.value as WeekView)}
          >
            <FormControlLabel value="cards" control={<Radio />} label="Cards" />
            <FormControlLabel value="grid" control={<Radio />} label="Grid" />
          </RadioGroup>

          <Divider className="my-3" />

          <Typography variant="subtitle2" className="mb-1 text-gray-700">
            Slots
          </Typography>
          <Typography variant="caption" className="mb-2 block text-gray-500">
            Deaktivierte Slots werden nicht angezeigt.
          </Typography>
          <FormGroup row>
            {ALL_SLOTS.map((slot) => {
              const isLastEnabled = enabledSlots.length === 1 && enabledSlots.includes(slot);
              return (
                <FormControlLabel
                  key={slot}
                  control={
                    <Checkbox
                      checked={enabledSlots.includes(slot)}
                      disabled={isLastEnabled}
                      onChange={(e) => setSlotEnabled(slot, e.target.checked)}
                    />
                  }
                  label={SLOT_LABELS[slot]}
                />
              );
            })}
          </FormGroup>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSettingsOpen(false)}>Fertig</Button>
        </DialogActions>
      </Dialog>
    </AppBarBase>
  );
}
