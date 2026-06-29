import { useMemo, useState } from 'react';
import { Box, Grid, TextField, InputAdornment } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AlbumCard from './AlbumCard';
import EmptyState from './EmptyState';
import type { Album } from '../types/album';

interface AlbumGridProps {
  albums: Album[];
  onAdd: () => void;
  onEdit: (album: Album) => void;
  onDelete: (album: Album) => void;
}

export default function AlbumGrid({ albums, onAdd, onEdit, onDelete }: AlbumGridProps) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return albums;
    return albums.filter(
      (a) =>
        a.title.toLowerCase().includes(term) ||
        a.artist.toLowerCase().includes(term) ||
        a.genre.toLowerCase().includes(term),
    );
  }, [albums, search]);

  if (albums.length === 0) {
    return (
      <EmptyState
        title="Your crate is empty"
        subtitle="Add the first album to start building your collection."
        buttonLabel="Add an album"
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
        {filtered.map((album) => (
          <Grid item key={album.id} xs={12} sm={6} md={4} lg={3}>
            <AlbumCard album={album} onEdit={onEdit} onDelete={onDelete} />
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}
