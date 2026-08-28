import { createTheme } from '@mui/material/styles';

/**
 * Farb-Primitives (Brand-Indigo/Violett basierend auf #4340d2 + Akzent-Orange).
 * Das eigentliche Styling erfolgt hauptsächlich über Tailwind.
 */
export const brand = {
  base: '#4340d2',
  baseDark: '#3633a8',
  baseLight: '#6966db',
  accent: '#ff9800',
} as const;

export const muiTheme = createTheme({
  palette: {
    primary: { main: brand.base, contrastText: '#ffffff' },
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
    MuiFormLabel: {
      styleOverrides: {
        // Lesbare Beschriftungen (Standard text.secondary ist zu blass).
        // Die Fokusfarbe (brand) bleibt über `&.Mui-focused` erhalten.
        root: { color: 'rgba(0, 0, 0, 0.87)' },
      },
    },
    MuiAutocomplete: {
      styleOverrides: { paper: { borderRadius: 10 } },
    },
  },
});
