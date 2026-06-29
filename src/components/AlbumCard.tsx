import {
  Card,
  Box,
  Typography,
  IconButton,
  Chip,
  Stack,
  Collapse,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import AlbumIcon from '@mui/icons-material/Album';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { useState } from 'react';
import { crateColors } from '../theme';
import type { Album } from '../types/album';

interface AlbumCardProps {
  album: Album;
  onEdit: (album: Album) => void;
  onDelete: (album: Album) => void;
}

export default function AlbumCard({ album, onEdit, onDelete }: AlbumCardProps) {
  const [tracksExpanded, setTracksExpanded] = useState(false);
  return (
    <Card
      elevation={0}
      sx={{
        position: 'relative',
        border: `1px solid ${crateColors.surfaceRaised}`,
        overflow: 'visible',
        '&:hover .vinyl-disc': {
          transform: 'translateX(14px) translateY(-6px) rotate(8deg)',
        },
        '@media (prefers-reduced-motion: reduce)': {
          '&:hover .vinyl-disc': { transform: 'none' },
        },
      }}
    >
      {/* The signature element: a vinyl disc sitting behind the cover art,
          peeking out further on hover — like sliding a record out of its sleeve. */}
      <Box
        className="vinyl-disc"
        sx={{
          position: 'absolute',
          top: 8,
          right: 8,
          width: '88%',
          aspectRatio: '1 / 1',
          borderRadius: '50%',
          background:
            'radial-gradient(circle at center, #15131A 0%, #15131A 28%, #2A2733 29%, #15131A 30%, #15131A 100%)',
          boxShadow: '0 6px 16px rgba(0,0,0,0.5)',
          transition: 'transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)',
          zIndex: 0,
        }}
      />

      <Box sx={{ position: 'relative', zIndex: 1 }}>
        <Box
          sx={{
            width: '100%',
            aspectRatio: '1 / 1',
            bgcolor: crateColors.surfaceRaised,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          {album.coverUrl ? (
            <Box
              component="img"
              src={album.coverUrl}
              alt={`${album.title} cover`}
              sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <AlbumIcon sx={{ fontSize: 56, color: crateColors.muted }} />
          )}
        </Box>

        <Box sx={{ p: 2 }}>
          <Typography variant="subtitle1" noWrap fontWeight={600}>
            {album.title}
          </Typography>
          <Typography variant="body2" color="text.secondary" noWrap>
            {album.artist} · {album.year}
          </Typography>

          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 1.5 }}>
            <Chip
              label={album.genre}
              size="small"
              sx={{
                bgcolor: 'rgba(232, 163, 61, 0.15)',
                color: 'primary.main',
                fontWeight: 600,
                fontSize: '0.7rem',
              }}
            />
            <Box>
              {album.tracks && album.tracks.length > 0 && (
                <IconButton
                  size="small"
                  onClick={() => setTracksExpanded(!tracksExpanded)}
                  aria-label="Toggle tracks"
                  sx={{
                    transform: tracksExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 0.3s',
                  }}
                >
                  <ExpandMoreIcon fontSize="small" />
                </IconButton>
              )}
              <IconButton size="small" onClick={() => onEdit(album)} aria-label={`Edit ${album.title}`}>
                <EditIcon fontSize="small" />
              </IconButton>
              <IconButton size="small" onClick={() => onDelete(album)} aria-label={`Delete ${album.title}`}>
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Box>
          </Stack>

          {album.tracks && album.tracks.length > 0 && (
            <Collapse in={tracksExpanded} timeout="auto" unmountOnExit>
              <Box sx={{ mt: 2, pt: 2, borderTop: '1px solid', borderColor: 'divider' }}>
                <Typography variant="caption" fontWeight={600} sx={{ mb: 1, display: 'block' }}>
                  Tracks ({album.tracks.length})
                </Typography>
                <Stack spacing={0.5}>
                  {album.tracks.map((track, idx) => (
                    <Typography key={`${track.position}-${track.title}-${idx}`} variant="caption" sx={{ display: 'flex', gap: 1 }}>
                      <span style={{ fontWeight: 600, minWidth: 24 }}>{track.position}.</span>
                      <span style={{ flex: 1 }}>{track.title}</span>
                      {track.duration && (
                        <span style={{ color: 'var(--mui-palette-text-secondary)', minWidth: 40 }}>
                          {Math.floor(track.duration / 1000 / 60)}:
                          {String(Math.floor((track.duration / 1000) % 60)).padStart(2, '0')}
                        </span>
                      )}
                    </Typography>
                  ))}
                </Stack>
              </Box>
            </Collapse>
          )}
        </Box>
      </Box>
    </Card>
  );
}
