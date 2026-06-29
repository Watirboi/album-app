import { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  FormControlLabel,
  Switch,
  TextField,
  InputAdornment,
  IconButton,
  Box,
  CircularProgress,
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckIcon from '@mui/icons-material/Check';
import { useShareSettings } from '../hooks/useShareSettings';

interface ShareWishlistDialogProps {
  open: boolean;
  userId: string;
  onClose: () => void;
}

export default function ShareWishlistDialog({ open, userId, onClose }: ShareWishlistDialogProps) {
  const { wishlistPublic, loading, setWishlistPublicFlag, shareUrl } = useShareSettings(userId);
  const [toggling, setToggling] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleToggle() {
    setToggling(true);
    try {
      await setWishlistPublicFlag(!wishlistPublic);
    } finally {
      setToggling(false);
    }
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      disableAutoFocus
      disableEnforceFocus
    >
      <DialogTitle>Share Your Wishlist</DialogTitle>
      <DialogContent>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
            <CircularProgress size={28} />
          </Box>
        ) : (
          <>
            <FormControlLabel
              control={<Switch checked={wishlistPublic} onChange={handleToggle} disabled={toggling} />}
              label="Make my wishlist viewable by anyone with the link"
            />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1, mb: 2 }}>
              Anyone with this link can view your wishlist — they can't edit, delete, or see your
              main collection. Turn the toggle off anytime to revoke access immediately.
            </Typography>

            {wishlistPublic && (
              <TextField
                value={shareUrl}
                fullWidth
                size="small"
                InputProps={{
                  readOnly: true,
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={handleCopy} edge="end" aria-label="Copy link">
                        {copied ? <CheckIcon fontSize="small" color="success" /> : <ContentCopyIcon fontSize="small" />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            )}
          </>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} variant="contained">
          Done
        </Button>
      </DialogActions>
    </Dialog>
  );
}
