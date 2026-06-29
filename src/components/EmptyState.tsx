import { Box, Typography, Button } from '@mui/material';
import AlbumIcon from '@mui/icons-material/Album';
import AddIcon from '@mui/icons-material/Add';
import { crateColors } from '../theme';

interface EmptyStateProps {
  title: string;
  subtitle: string;
  buttonLabel: string;
  onAdd: () => void;
}

export default function EmptyState({ title, subtitle, buttonLabel, onAdd }: EmptyStateProps) {
  return (
    <Box
      sx={{
        textAlign: 'center',
        py: 10,
        px: 2,
        border: `1px dashed ${crateColors.surfaceRaised}`,
        borderRadius: 2,
      }}
    >
      <AlbumIcon sx={{ fontSize: 64, color: crateColors.muted, mb: 2 }} />
      <Typography variant="h6" sx={{ mb: 1 }}>
        {title}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        {subtitle}
      </Typography>
      <Button variant="contained" startIcon={<AddIcon />} onClick={onAdd}>
        {buttonLabel}
      </Button>
    </Box>
  );
}
