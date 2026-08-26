import { createTheme } from '@mui/material/styles';

/**
 * Farb-Primitives passend zum Logo (Material-Grün + Akzent-Orange).
 * Das eigentliche Styling erfolgt hauptsächlich über Tailwind.
 */
export const brand = {
  green: '#2e7d32',
  greenDark: '#1b5e20',
  greenLight: '#a5d6a7',
  accent: '#ff9800',
} as const;

export const muiTheme = createTheme({
  palette: {
    primary: { main: brand.green, contrastText: '#ffffff' },
    secondary: { main: brand.accent },
    background: { default: '#f8fafc' },
  },
  typography: {
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  },
  shape: { borderRadius: 10 },
  components: {
    MuiButton: {
      styleOverrides: { root: { textTransform: 'none' } },
    },
    MuiAutocomplete: {
      styleOverrides: { paper: { borderRadius: 10 } },
    },
  },
});
