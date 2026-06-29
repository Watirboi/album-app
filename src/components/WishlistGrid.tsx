import { useMemo, useState } from 'react';
import { Box, Grid, TextField, InputAdornment } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import WishlistCard from './WishlistCard';
import EmptyState from './EmptyState';
import type { WishlistItem } from '../types/wishlist';

interface WishlistGridProps {
  items: WishlistItem[];
  onAdd: () => void;
  onEdit: (item: WishlistItem) => void;
  onDelete: (item: WishlistItem) => void;
  onGotIt: (item: WishlistItem) => void;
}

export default function WishlistGrid({ items, onAdd, onEdit, onDelete, onGotIt }: WishlistGridProps) {
  const [search, setSearch] = useState('');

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

  if (items.length === 0) {
    return (
      <EmptyState
        title="Your wishlist is empty"
        subtitle="Add an album you're hoping to track down next."
        buttonLabel="Add to wishlist"
        onAdd={onAdd}
      />
    );
  }

  return (
    <Box>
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
            <WishlistCard item={item} onEdit={onEdit} onDelete={onDelete} onGotIt={onGotIt} />
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}
