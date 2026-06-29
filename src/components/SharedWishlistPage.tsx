import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Container,
  Typography,
  CircularProgress,
  Grid,
  TextField,
  InputAdornment,
  AppBar,
  Toolbar,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AlbumIcon from '@mui/icons-material/Album';
import { doc, getDoc, collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { crateColors } from '../theme';
import WishlistCard from './WishlistCard';
import type { WishlistItem } from '../types/wishlist';

type Status = 'checking' | 'not-shared' | 'shared' | 'error';

export default function SharedWishlistPage({ userId }: { userId: string }) {
  const [status, setStatus] = useState<Status>('checking');
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [search, setSearch] = useState('');

  // First confirm the owner currently has sharing turned on. This re-checks
  // on load, so a revoked link stops working immediately for new visits.
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;

    getDoc(doc(db, 'shareSettings', userId))
      .then((snap) => {
        const isPublic = snap.exists() && !!snap.data().wishlistPublic;
        if (!isPublic) {
          setStatus('not-shared');
          return;
        }
        setStatus('shared');

        const q = query(
          collection(db, 'wishlist'),
          where('userId', '==', userId),
          orderBy('createdAt', 'desc'),
        );
        unsubscribe = onSnapshot(
          q,
          (snapshot) => {
            setItems(snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WishlistItem, 'id'>) })));
          },
          (err) => {
            console.error('Failed to load wishlist:', err);
            setStatus('error');
          },
        );
      })
      .catch((err) => {
        console.warn('Failed to check share settings (link may be private):', err.code);
        setStatus('not-shared');
      });

    return () => unsubscribe?.();
  }, [userId]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (i) =>
        i.title.toLowerCase().includes(term) ||
        i.artist.toLowerCase().includes(term) ||
        i.genre.toLowerCase().includes(term),
    );
  }, [items, search]);

  if (status === 'checking') {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 10 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (status === 'not-shared' || status === 'error') {
    return (
      <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', p: 3 }}>
        <Box sx={{ textAlign: 'center', maxWidth: 380 }}>
          <AlbumIcon sx={{ fontSize: 56, color: crateColors.muted, mb: 2 }} />
          <Typography variant="h6" sx={{ mb: 1 }}>
            This wishlist isn't available
          </Typography>
          <Typography variant="body2" color="text.secondary">
            The owner may have turned off sharing, or the link is incorrect.
          </Typography>
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh' }}>
      <AppBar position="sticky" elevation={0}>
        <Toolbar sx={{ gap: 1.5 }}>
          <AlbumIcon sx={{ color: 'primary.main' }} />
          <Typography variant="h6" sx={{ fontSize: '1.1rem' }}>
            The Crate — Shared Wishlist
          </Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          You're viewing a read-only wishlist. Spotted something to gift? No pressure — just letting
          you browse.
        </Typography>

        {items.length === 0 ? (
          <Typography color="text.secondary">This wishlist is empty right now.</Typography>
        ) : (
          <>
            <TextField
              placeholder="Search by title, artist, or genre…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              fullWidth
              size="small"
              sx={{ mb: 3, maxWidth: 420 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
              }}
            />
            <Grid container spacing={3}>
              {filtered.map((item) => (
                <Grid item key={item.id} xs={12} sm={6} md={4} lg={3}>
                  <WishlistCard item={item} readOnly />
                </Grid>
              ))}
            </Grid>
          </>
        )}
      </Container>
    </Box>
  );
}
