import { createTheme } from '@mui/material/styles';

// Visual identity: "the record crate" — a tactile, analog feel rather than
// a generic admin-dashboard look. Deep plum-charcoal surfaces (like the
// inside of a record store), a warm amber accent pulled from vintage
// vinyl labels, and a muted teal pulled from old jazz sleeve printing.
const palette = {
  background: '#1C1A22', // deep plum-charcoal, like dim crate-digging light
  surface: '#272432', // card surface, one step up from background
  surfaceRaised: '#322E3F',
  amber: '#E8A33D', // vinyl label gold — primary accent
  teal: '#5C9090', // muted jazz-sleeve teal — secondary accent
  cream: '#F2EDE4', // off-white label paper
  muted: '#A8A0B5',
};

export const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: palette.amber, contrastText: '#1C1A22' },
    secondary: { main: palette.teal, contrastText: '#1C1A22' },
    background: { default: palette.background, paper: palette.surface },
    text: { primary: palette.cream, secondary: palette.muted },
    error: { main: '#D96C5F' },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: '"Work Sans", system-ui, sans-serif',
    h1: { fontFamily: '"Oswald", sans-serif', fontWeight: 700, letterSpacing: 0.5 },
    h4: {
      fontFamily: '"Oswald", sans-serif',
      fontWeight: 600,
      letterSpacing: 1,
      textTransform: 'uppercase',
    },
    h6: { fontFamily: '"Oswald", sans-serif', fontWeight: 600, letterSpacing: 0.5 },
    button: { fontFamily: '"Oswald", sans-serif', fontWeight: 600, letterSpacing: 0.5 },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 8, textTransform: 'uppercase' },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: 'none' },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: palette.surface,
          borderBottom: `1px solid ${palette.surfaceRaised}`,
        },
      },
    },
  },
});

export const crateColors = palette;
