import { Card, Box, Typography, IconButton, Chip, Stack, Button, Collapse } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import AlbumIcon from '@mui/icons-material/Album';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { useState } from 'react';
import { crateColors } from '../theme';
import type { WishlistItem } from '../types/wishlist';

interface WishlistCardProps {
  item: WishlistItem;
  onEdit?: (item: WishlistItem) => void;
  onDelete?: (item: WishlistItem) => void;
  onGotIt?: (item: WishlistItem) => void;
  readOnly?: boolean;
}

const PRIORITY_COLOR: Record<string, string> = {
  High: '#D96C5F',
  Medium: '#E8A33D',
  Low: '#5C9090',
};

export default function WishlistCard({ item, onEdit, onDelete, onGotIt, readOnly = false }: WishlistCardProps) {
  const [tracksExpanded, setTracksExpanded] = useState(false);
  return (
    <Card
      elevation={0}
      sx={{
        border: `1px solid ${crateColors.surfaceRaised}`,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Box
        sx={{
          width: '100%',
          aspectRatio: '1 / 1',
          bgcolor: crateColors.surfaceRaised,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {item.coverUrl ? (
          <Box
            component="img"
            src={item.coverUrl}
            alt={`${item.title} cover`}
            sx={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.85 }}
          />
        ) : (
          <AlbumIcon sx={{ fontSize: 56, color: crateColors.muted }} />
        )}
        <Chip
          label={item.priority}
          size="small"
          sx={{
            position: 'absolute',
            top: 8,
            left: 8,
            bgcolor: PRIORITY_COLOR[item.priority],
            color: '#1C1A22',
            fontWeight: 700,
            fontSize: '0.65rem',
          }}
        />
      </Box>

      <Box sx={{ p: 2, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        <Typography variant="subtitle1" noWrap fontWeight={600}>
          {item.title}
        </Typography>
        <Typography variant="body2" color="text.secondary" noWrap>
          {item.artist}
          {item.year ? ` · ${item.year}` : ''}
        </Typography>

        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 1.5 }}>
          <Chip
            label={item.genre}
            size="small"
            sx={{
              bgcolor: 'rgba(92, 144, 144, 0.18)',
              color: 'secondary.main',
              fontWeight: 600,
              fontSize: '0.7rem',
            }}
          />
          <Box>
            {item.tracks && item.tracks.length > 0 && !readOnly && (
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
            {!readOnly && (
              <>
                <IconButton size="small" onClick={() => onEdit?.(item)} aria-label={`Edit ${item.title}`}>
                  <EditIcon fontSize="small" />
                </IconButton>
                <IconButton size="small" onClick={() => onDelete?.(item)} aria-label={`Remove ${item.title}`}>
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </>
            )}
          </Box>
        </Stack>

        {item.tracks && item.tracks.length > 0 && (
          <Collapse in={tracksExpanded} timeout="auto" unmountOnExit>
            <Box sx={{ mt: 2, pt: 2, borderTop: '1px solid', borderColor: 'divider' }}>
              <Typography variant="caption" fontWeight={600} sx={{ mb: 1, display: 'block' }}>
                Tracks ({item.tracks.length})
              </Typography>
              <Stack spacing={0.5}>
                {item.tracks.map((track, idx) => (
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

        {!readOnly && (
          <Button
            fullWidth
            size="small"
            variant="outlined"
            startIcon={<CheckCircleIcon fontSize="small" />}
            onClick={() => onGotIt?.(item)}
            sx={{ mt: 2 }}
          >
            Got It!
          </Button>
        )}
      </Box>
    </Card>
  );
}
