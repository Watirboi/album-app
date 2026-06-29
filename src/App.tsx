import { useState } from 'react';
import { Box, Container, Fab, CircularProgress, Alert, Tabs, Tab, Stack, Button, Dialog, DialogTitle, DialogContent, DialogActions, Select, FormControl, InputLabel, MenuItem } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import IosShareIcon from '@mui/icons-material/IosShare';
import SyncIcon from '@mui/icons-material/Sync';
import { useAuth } from './contexts/AuthContext';
import { useAlbums } from './hooks/useAlbums';
import { useWishlist } from './hooks/useWishlist';
import { useMigrateAlbumTracks } from './hooks/useMigrateAlbumTracks';
import LoginPage from './components/LoginPage';
import Header from './components/Header';
import AlbumGrid from './components/AlbumGrid';
import AlbumDialog from './components/AlbumDialog';
import WishlistGrid from './components/WishlistGrid';
import WishlistDialog from './components/WishlistDialog';
import ShareWishlistDialog from './components/ShareWishlistDialog';
import ConfirmDeleteDialog from './components/ConfirmDeleteDialog';
import type { Album, AlbumFormValues } from './types/album';
import type { WishlistItem, WishlistFormValues } from './types/wishlist';

export default function App() {
  const { user, loading: authLoading } = useAuth();

  if (authLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 10 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return <CollectionView userId={user.uid} />;
}

type ViewTab = 'collection' | 'wishlist';

function CollectionView({ userId }: { userId: string }) {
  const albumsApi = useAlbums(userId);
  const wishlistApi = useWishlist(userId);
  const { migrating, progress, migrateAlbumTracks } = useMigrateAlbumTracks(userId);

  const [tab, setTab] = useState<ViewTab>('collection');

  // Album dialog state
  const [albumDialogOpen, setAlbumDialogOpen] = useState(false);
  const [editingAlbum, setEditingAlbum] = useState<Album | null>(null);
  const [albumToDelete, setAlbumToDelete] = useState<Album | null>(null);

  // Wishlist dialog state
  const [wishlistDialogOpen, setWishlistDialogOpen] = useState(false);
  const [editingWishlistItem, setEditingWishlistItem] = useState<WishlistItem | null>(null);
  const [wishlistItemToDelete, setWishlistItemToDelete] = useState<WishlistItem | null>(null);

  const [deleting, setDeleting] = useState(false);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [migrationDialogOpen, setMigrationDialogOpen] = useState(false);
  const [albumSort, setAlbumSort] = useState<'title' | 'artist'>('title');
  const [wishlistSort, setWishlistSort] = useState<'title' | 'artist'>('title');

  // --- Album actions ---
  function openAddAlbum() {
    setEditingAlbum(null);
    setAlbumDialogOpen(true);
  }
  function openEditAlbum(album: Album) {
    setEditingAlbum(album);
    setAlbumDialogOpen(true);
  }
  async function handleSaveAlbum(values: AlbumFormValues, coverFile: File | null, fetchedCoverUrl?: string | null) {
    if (editingAlbum) {
      await albumsApi.updateAlbum(editingAlbum, values, coverFile, fetchedCoverUrl);
    } else {
      await albumsApi.createAlbum(userId, values, coverFile, fetchedCoverUrl);
    }
  }
  async function handleConfirmDeleteAlbum() {
    if (!albumToDelete) return;
    setDeleting(true);
    try {
      await albumsApi.removeAlbum(albumToDelete);
      setAlbumToDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  // --- Wishlist actions ---
  function openAddWishlistItem() {
    setEditingWishlistItem(null);
    setWishlistDialogOpen(true);
  }
  function openEditWishlistItem(item: WishlistItem) {
    setEditingWishlistItem(item);
    setWishlistDialogOpen(true);
  }
  async function handleSaveWishlistItem(values: WishlistFormValues, coverFile: File | null, fetchedCoverUrl?: string | null) {
    if (editingWishlistItem) {
      await wishlistApi.updateWishlistItem(editingWishlistItem, values, coverFile, fetchedCoverUrl);
    } else {
      await wishlistApi.createWishlistItem(userId, values, coverFile, fetchedCoverUrl);
    }
  }
  async function handleConfirmDeleteWishlistItem() {
    if (!wishlistItemToDelete) return;
    setDeleting(true);
    try {
      await wishlistApi.removeWishlistItem(wishlistItemToDelete);
      setWishlistItemToDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  // "Got it!" — promote a wishlist item into the real collection. Reuses
  // the cover image already in Storage rather than re-uploading it, then
  // removes the wishlist entry (keeping the Storage file, since the new
  // album doc now points at it).
  async function handleGotIt(item: WishlistItem) {
    await albumsApi.createAlbumFromExisting(
      userId,
      {
        title: item.title,
        artist: item.artist,
        year: item.year ?? new Date().getFullYear(),
        genre: item.genre,
        notes: item.notes ?? '',
      },
      item.coverUrl,
      item.coverStoragePath,
    );
    await wishlistApi.removeWishlistItem(item, true);
  }

  const isCollectionTab = tab === 'collection';
  const error = isCollectionTab ? albumsApi.error : wishlistApi.error;
  const loading = isCollectionTab ? albumsApi.loading : wishlistApi.loading;
  const isEmpty = isCollectionTab ? albumsApi.albums.length === 0 : wishlistApi.items.length === 0;

  function getSortedAlbums() {
    const sorted = [...albumsApi.albums];
    if (albumSort === 'artist') {
      sorted.sort((a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title));
    } else {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    }
    return sorted;
  }

  function getSortedWishlist() {
    const sorted = [...wishlistApi.items];
    if (wishlistSort === 'artist') {
      sorted.sort((a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title));
    } else {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    }
    return sorted;
  }

  return (
    <Box sx={{ minHeight: '100vh' }}>
      <Header />
      <Container maxWidth="lg" sx={{ py: 4, pb: 12 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
          <Tabs value={tab} onChange={(_, v) => setTab(v)}>
            <Tab label={`Collection (${albumsApi.albums.length})`} value="collection" />
            <Tab label={`Wishlist (${wishlistApi.items.length})`} value="wishlist" />
          </Tabs>
          <Stack direction="row" gap={1} alignItems="center">
            <FormControl size="small" sx={{ minWidth: 120 }}>
              <InputLabel>Sort</InputLabel>
              <Select
                value={isCollectionTab ? albumSort : wishlistSort}
                onChange={(e) => (isCollectionTab ? setAlbumSort(e.target.value as typeof albumSort) : setWishlistSort(e.target.value as typeof wishlistSort))}
                label="Sort"
              >
                <MenuItem value="title">By Title</MenuItem>
                <MenuItem value="artist">By Artist</MenuItem>
              </Select>
            </FormControl>
            {isCollectionTab && (
              <Button
                size="small"
                variant="outlined"
                startIcon={<SyncIcon fontSize="small" />}
                onClick={() => setMigrationDialogOpen(true)}
              >
                Migrate Tracks
              </Button>
            )}
            {!isCollectionTab && (
              <Button
                size="small"
                variant="outlined"
                startIcon={<IosShareIcon fontSize="small" />}
                onClick={() => setShareDialogOpen(true)}
              >
                Share
              </Button>
            )}
          </Stack>
        </Stack>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
            <CircularProgress />
          </Box>
        ) : isCollectionTab ? (
          <AlbumGrid
            albums={getSortedAlbums()}
            onAdd={openAddAlbum}
            onEdit={openEditAlbum}
            onDelete={setAlbumToDelete}
          />
        ) : (
          <WishlistGrid
            items={getSortedWishlist()}
            onAdd={openAddWishlistItem}
            onEdit={openEditWishlistItem}
            onDelete={setWishlistItemToDelete}
            onGotIt={handleGotIt}
          />
        )}
      </Container>

      {!loading && !isEmpty && (
        <Fab
          color="primary"
          aria-label={isCollectionTab ? 'Add album' : 'Add to wishlist'}
          onClick={isCollectionTab ? openAddAlbum : openAddWishlistItem}
          sx={{ position: 'fixed', bottom: 24, right: 24 }}
        >
          <AddIcon />
        </Fab>
      )}

      <AlbumDialog
        open={albumDialogOpen}
        album={editingAlbum}
        onClose={() => setAlbumDialogOpen(false)}
        onSave={handleSaveAlbum}
      />

      <WishlistDialog
        open={wishlistDialogOpen}
        item={editingWishlistItem}
        onClose={() => setWishlistDialogOpen(false)}
        onSave={handleSaveWishlistItem}
      />

      <ShareWishlistDialog
        open={shareDialogOpen}
        userId={userId}
        onClose={() => setShareDialogOpen(false)}
      />

      <ConfirmDeleteDialog
        open={!!albumToDelete}
        title="Remove album?"
        description={`This will permanently remove "${albumToDelete?.title}" by ${albumToDelete?.artist} from your collection.`}
        onCancel={() => setAlbumToDelete(null)}
        onConfirm={handleConfirmDeleteAlbum}
        deleting={deleting}
      />

      <ConfirmDeleteDialog
        open={!!wishlistItemToDelete}
        title="Remove from wishlist?"
        description={`This will permanently remove "${wishlistItemToDelete?.title}" by ${wishlistItemToDelete?.artist} from your wishlist.`}
        onCancel={() => setWishlistItemToDelete(null)}
        onConfirm={handleConfirmDeleteWishlistItem}
        deleting={deleting}
      />

      <Dialog
        open={migrationDialogOpen}
        onClose={() => !migrating && setMigrationDialogOpen(false)}
        disableAutoFocus
        disableEnforceFocus
      >
        <DialogTitle>Migrate Album Tracks</DialogTitle>
        <DialogContent sx={{ minWidth: 400 }}>
          {!progress ? (
            <Box sx={{ pt: 2 }}>
              <p>
                This will fetch track listings from MusicBrainz for all albums in your collection that don't already have
                tracks. This may take a few minutes depending on how many albums you have.
              </p>
              <p>
                <strong>Note:</strong> Albums that already have tracks will be skipped.
              </p>
            </Box>
          ) : (
            <Box sx={{ pt: 2 }}>
              <Box sx={{ mb: 2 }}>
                <CircularProgress variant="determinate" value={(progress.current / progress.total) * 100} />
              </Box>
              <Box sx={{ mb: 2 }}>
                {progress.current} / {progress.total}
              </Box>
              <Box sx={{ color: 'text.secondary', fontSize: '0.9rem' }}>{progress.status}</Box>
              {progress.error && (
                <Alert severity="error" sx={{ mt: 2 }}>
                  {progress.error}
                </Alert>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setMigrationDialogOpen(false)} disabled={migrating}>
            {progress ? 'Close' : 'Cancel'}
          </Button>
          {!progress && (
            <Button onClick={async () => await migrateAlbumTracks()} variant="contained" disabled={migrating}>
              Start Migration
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
}
