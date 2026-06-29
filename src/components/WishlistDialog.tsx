import { useEffect, useState, type ChangeEvent } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  MenuItem,
  Box,
  Avatar,
  Stack,
  Alert,
  CircularProgress,
  Paper,
  Typography,
  Select,
  FormControl,
  InputLabel,
} from '@mui/material';
import UploadIcon from '@mui/icons-material/Upload';
import SearchIcon from '@mui/icons-material/Search';
import ImageIcon from '@mui/icons-material/Image';
import ClearIcon from '@mui/icons-material/Clear';
import { GENRES, type Track } from '../types/album';
import { PRIORITIES, type WishlistItem, type WishlistFormValues } from '../types/wishlist';
import {
  searchMusicBrainz,
  fetchMusicBrainzRelease,
  fetchCoverArt,
  extractTracksFromRelease,
  getArtistName,
  getYearFromDate,
  type MBAlbum,
} from '../utils/musicbrainz';

interface WishlistDialogProps {
  open: boolean;
  item: WishlistItem | null; // null = adding a new item
  onClose: () => void;
  onSave: (values: WishlistFormValues, coverFile: File | null, fetchedCoverUrl?: string | null) => Promise<void>;
}

const emptyValues: WishlistFormValues = {
  title: '',
  artist: '',
  year: new Date().getFullYear(),
  genre: GENRES[0],
  priority: 'Medium',
  notes: '',
};

export default function WishlistDialog({ open, item, onClose, onSave }: WishlistDialogProps) {
  const [values, setValues] = useState<WishlistFormValues>(emptyValues);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [mbResults, setMbResults] = useState<MBAlbum[]>([]);
  const [searching, setSearching] = useState(false);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [fetchedCoverUrl, setFetchedCoverUrl] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'relevance' | 'title' | 'date'>('relevance');

  useEffect(() => {
    if (open) {
      setValues(
        item
          ? {
              title: item.title,
              artist: item.artist,
              year: item.year ?? new Date().getFullYear(),
              genre: item.genre,
              priority: item.priority,
              notes: item.notes ?? '',
              tracks: item.tracks,
            }
          : emptyValues,
      );
      setCoverFile(null);
      setPreviewUrl(item?.coverUrl ?? null);
      setError(null);
      setSearchQuery('');
      setMbResults([]);
      setTracks(item?.tracks ?? []);
      setFetchedCoverUrl(null);
    }
  }, [open, item]);

  async function handleMusicBrainzSearch(query: string) {
    if (!query.trim()) {
      setMbResults([]);
      return;
    }
    setSearching(true);
    try {
      const results = await searchMusicBrainz(query);
      setMbResults(results);
    } catch (err) {
      console.error('MusicBrainz search failed', err);
      setError('Failed to search MusicBrainz');
    } finally {
      setSearching(false);
    }
  }

  function getSortedResults() {
    const sorted = [...mbResults];

    if (sortBy === 'title') {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'date') {
      sorted.sort((a, b) => {
        const dateA = a['first-release-date'] || '';
        const dateB = b['first-release-date'] || '';
        return dateA.localeCompare(dateB);
      });
    }
    // relevance is default order from API

    return sorted;
  }

  async function handleSelectMBAlbum(mbAlbum: MBAlbum) {
    setSearching(true);
    try {
      const release = await fetchMusicBrainzRelease(mbAlbum.id);
      const coverUrl = await fetchCoverArt(mbAlbum.id);
      const releaseTracks = extractTracksFromRelease(release);

      setValues({
        title: release.title,
        artist: getArtistName(release),
        year: getYearFromDate(release.date),
        genre: values.genre,
        priority: values.priority,
        notes: values.notes,
        tracks: releaseTracks,
      });

      if (coverUrl) {
        setPreviewUrl(coverUrl);
        setFetchedCoverUrl(coverUrl);
      }

      setTracks(releaseTracks);
      setMbResults([]);
      setSearchQuery('');
    } catch (err) {
      console.error('Failed to fetch MusicBrainz release', err);
      setError('Failed to load album details from MusicBrainz');
    } finally {
      setSearching(false);
    }
  }

  async function handleFetchCoverArt() {
    if (!values.title.trim() || !values.artist.trim()) {
      setError('Please enter title and artist to fetch cover art.');
      return;
    }

    setSearching(true);
    setError(null);
    try {
      // Search for the album
      const searchQuery = `${values.artist} ${values.title}`;
      const results = await searchMusicBrainz(searchQuery);

      if (results.length === 0) {
        setError('No albums found on MusicBrainz for this title and artist.');
        setSearching(false);
        return;
      }

      // Fetch cover art for the first result
      const coverUrl = await fetchCoverArt(results[0].id);

      if (coverUrl) {
        setPreviewUrl(coverUrl);
        setFetchedCoverUrl(coverUrl);
        setError(null);
      } else {
        setError('No cover art found for this album on MusicBrainz.');
      }
    } catch (err) {
      console.error('Failed to fetch cover art', err);
      setError('Failed to fetch cover art. Please try again.');
    } finally {
      setSearching(false);
    }
  }

  function handleClearSearch() {
    setSearchQuery('');
    setMbResults([]);
    setError(null);
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function handleSubmit() {
    if (!values.title.trim() || !values.artist.trim()) {
      setError('Title and artist are required.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const safeValues = {
        title: values.title || '',
        artist: values.artist || '',
        year: values.year || new Date().getFullYear(),
        genre: values.genre || GENRES[0],
        priority: values.priority || 'Medium' as const,
        notes: values.notes || '',
        tracks,
      };
      console.log('Submitting wishlist item with values:', safeValues);
      await onSave(safeValues, coverFile, fetchedCoverUrl);
      onClose();
    } catch (err) {
      console.error(err);
      setError('Could not save this wishlist item. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={saving ? undefined : onClose}
      fullWidth
      maxWidth="sm"
      disableAutoFocus
      disableEnforceFocus
    >
      <DialogTitle>{item ? 'Edit Wishlist Item' : 'Add to Wishlist'}</DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 3 }}>
          <Avatar src={previewUrl ?? undefined} variant="rounded" sx={{ width: 72, height: 72 }} />
          <Stack direction="column" spacing={1}>
            <Button component="label" variant="outlined" startIcon={<UploadIcon />} size="small">
              {previewUrl ? 'Change Cover' : 'Upload Cover (optional)'}
              <input type="file" accept="image/*" hidden onChange={handleFileChange} />
            </Button>
            <Button
              onClick={handleFetchCoverArt}
              disabled={searching || !values.title.trim() || !values.artist.trim()}
              variant="outlined"
              size="small"
              startIcon={<ImageIcon />}
            >
              Fetch Cover Art
            </Button>
          </Stack>
        </Stack>

        <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
          <TextField
            label="Search MusicBrainz"
            placeholder="Artist - Album name"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                if (searchQuery.trim().length > 0) {
                  handleMusicBrainzSearch(searchQuery);
                }
              }
            }}
            fullWidth
            disabled={searching}
            size="small"
          />
          <Button
            onClick={() => {
              if (searchQuery.trim().length > 0) {
                handleMusicBrainzSearch(searchQuery);
              }
            }}
            disabled={searching || searchQuery.trim().length === 0}
            variant="outlined"
            size="small"
            startIcon={<SearchIcon />}
            sx={{ mt: 0.5 }}
          >
            Search
          </Button>
          <Button
            onClick={handleClearSearch}
            disabled={searching || (searchQuery.length === 0 && mbResults.length === 0)}
            variant="outlined"
            size="small"
            startIcon={<ClearIcon />}
            sx={{ mt: 0.5 }}
          >
            Clear
          </Button>
        </Stack>

        {searching && (
          <Box sx={{ display: 'flex', justifyContent: 'center', my: 1 }}>
            <CircularProgress size={24} />
          </Box>
        )}

        {mbResults.length > 0 && (
          <FormControl size="small" sx={{ mb: 2, minWidth: 150 }}>
            <InputLabel>Sort By</InputLabel>
            <Select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} label="Sort By">
              <MenuItem value="relevance">Relevance</MenuItem>
              <MenuItem value="title">Title (A-Z)</MenuItem>
              <MenuItem value="date">Release Date</MenuItem>
            </Select>
          </FormControl>
        )}

        {mbResults.length > 0 && (
          <Paper
            sx={{
              maxHeight: 200,
              overflow: 'auto',
              mb: 2,
              border: '1px solid',
              borderColor: 'divider',
            }}
          >
            {getSortedResults().map((result) => (
              <Box
                key={result.id}
                onClick={() => handleSelectMBAlbum(result)}
                sx={{
                  p: 1.5,
                  borderBottom: '1px solid',
                  borderColor: 'divider',
                  cursor: 'pointer',
                  '&:hover': { bgcolor: 'action.hover' },
                  '&:last-child': { borderBottom: 'none' },
                }}
              >
                <Typography variant="body2" fontWeight={600}>
                  {result.title}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {getArtistName(result)} · {result['first-release-date']?.split('-')[0] || 'N/A'}
                </Typography>
              </Box>
            ))}
          </Paper>
        )}

        <Stack spacing={2}>
          <TextField
            label="Title"
            value={values.title}
            onChange={(e) => setValues({ ...values, title: e.target.value })}
            required
            fullWidth
          />
          <TextField
            label="Artist"
            value={values.artist}
            onChange={(e) => setValues({ ...values, artist: e.target.value })}
            required
            fullWidth
          />
          <Stack direction="row" spacing={2}>
            <TextField
              label="Year (if known)"
              type="number"
              value={values.year}
              onChange={(e) => setValues({ ...values, year: Number(e.target.value) })}
              fullWidth
            />
            <TextField
              select
              label="Genre"
              value={values.genre}
              onChange={(e) => setValues({ ...values, genre: e.target.value })}
              fullWidth
            >
              {GENRES.map((g) => (
                <MenuItem key={g} value={g}>
                  {g}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
          <TextField
            select
            label="Priority"
            value={values.priority}
            onChange={(e) =>
              setValues({ ...values, priority: e.target.value as WishlistFormValues['priority'] })
            }
            fullWidth
          >
            {PRIORITIES.map((p) => (
              <MenuItem key={p} value={p}>
                {p}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Notes"
            value={values.notes}
            onChange={(e) => setValues({ ...values, notes: e.target.value })}
            multiline
            minRows={2}
            fullWidth
            placeholder="Which pressing, where to find it, gift idea for…"
          />

          {tracks.length > 0 && (
            <Box>
              <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
                Tracks ({tracks.length})
              </Typography>
              <Paper
                sx={{
                  maxHeight: 250,
                  overflow: 'auto',
                  bgcolor: 'action.hover',
                }}
              >
                {tracks.map((track, idx) => (
                  <Box
                    key={`${track.position}-${track.title}-${idx}`}
                    sx={{
                      p: 1,
                      borderBottom: '1px solid',
                      borderColor: 'divider',
                      '&:last-child': { borderBottom: 'none' },
                      display: 'flex',
                      gap: 2,
                    }}
                  >
                    <Typography variant="caption" sx={{ minWidth: 24, fontWeight: 600 }}>
                      {track.position}.
                    </Typography>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="caption">{track.title}</Typography>
                      {track.duration && (
                        <Typography variant="caption" color="text.secondary" display="block">
                          {Math.floor(track.duration / 1000 / 60)}:
                          {String(Math.floor((track.duration / 1000) % 60)).padStart(2, '0')}
                        </Typography>
                      )}
                    </Box>
                  </Box>
                ))}
              </Paper>
            </Box>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Box sx={{ position: 'relative' }}>
          <Button onClick={handleSubmit} variant="contained" disabled={saving}>
            {item ? 'Save Changes' : 'Add to Wishlist'}
          </Button>
          {saving && (
            <CircularProgress
              size={20}
              sx={{ position: 'absolute', top: '50%', left: '50%', mt: '-10px', ml: '-10px' }}
            />
          )}
        </Box>
      </DialogActions>
    </Dialog>
  );
}
