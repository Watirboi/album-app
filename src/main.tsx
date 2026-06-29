import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { theme } from './theme';
import { AuthProvider } from './contexts/AuthContext';
import App from './App';
import SharedWishlistPage from './components/SharedWishlistPage';

// Minimal manual routing: a full router isn't needed for one public route.
// Anything matching /shared/:userId renders the public, unauthenticated
// wishlist view instead of the normal (auth-gated) app.
const sharedMatch = window.location.pathname.match(/^\/shared\/([^/]+)\/?$/);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {sharedMatch ? (
        <SharedWishlistPage userId={decodeURIComponent(sharedMatch[1])} />
      ) : (
        <AuthProvider>
          <App />
        </AuthProvider>
      )}
    </ThemeProvider>
  </StrictMode>,
);
