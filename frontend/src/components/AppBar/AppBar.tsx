import { useState } from 'react';
import AppBarBase from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Divider from '@mui/material/Divider';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import SettingsIcon from '@mui/icons-material/Settings';
import logo from '../../assets/logo.svg';
import { WEEKDAY_FULL } from '../../utils/date';
import { useWeekSettings } from '../../context/WeekSettingsContext';

export interface AppBarProps {
  /** Anzeigequalifier wie "KW 35 / 2026". */
  weekLabel: string;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onToday: () => void;
  canPrevWeek: boolean;
  canNextWeek: boolean;
}

export function AppBar({
  weekLabel,
  onPrevWeek,
  onNextWeek,
  onToday,
  canPrevWeek,
  canNextWeek,
}: AppBarProps) {
  const { weekStart, setWeekStart } = useWeekSettings();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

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
            {weekLabel}
          </Typography>
        </div>

        <div className="ml-auto flex items-center gap-0.5">
          <Tooltip title="Vorherige Woche">
            <span>
              <IconButton
                aria-label="Vorherige Woche"
                color="inherit"
                disabled={!canPrevWeek}
                onClick={onPrevWeek}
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

          <Tooltip title="Nächste Woche">
            <span>
              <IconButton
                aria-label="Nächste Woche"
                color="inherit"
                disabled={!canNextWeek}
                onClick={onNextWeek}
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
              onClick={(e) => setAnchorEl(e.currentTarget)}
            >
              <SettingsIcon />
            </IconButton>
          </Tooltip>
        </div>

        <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
          <MenuItem disabled className="opacity-60">
            <Typography variant="subtitle2">Woche beginnt am</Typography>
          </MenuItem>
          <Divider />
          {[0, 1, 2, 3, 4, 5, 6].map((day) => (
            <MenuItem
              key={day}
              selected={day === weekStart}
              onClick={() => {
                setWeekStart(day as never);
                setAnchorEl(null);
              }}
            >
              {WEEKDAY_FULL[day]}
            </MenuItem>
          ))}
        </Menu>
      </Toolbar>
    </AppBarBase>
  );
}
