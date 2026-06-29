import { AppBar, Toolbar, Typography, Button, Box, Avatar } from '@mui/material';
import AlbumIcon from '@mui/icons-material/Album';
import { useAuth } from '../contexts/AuthContext';

export default function Header() {
  const { user, logout } = useAuth();

  return (
    <AppBar position="sticky" elevation={0}>
      <Toolbar sx={{ gap: 2 }}>
        <AlbumIcon sx={{ color: 'primary.main' }} />
        <Typography variant="h6" component="h1" sx={{ flexGrow: 1, fontSize: '1.1rem' }}>
          The Crate
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          {user?.photoURL ? (
            <Avatar src={user.photoURL} sx={{ width: 30, height: 30 }} />
          ) : (
            <Avatar sx={{ width: 30, height: 30, bgcolor: 'secondary.main', fontSize: '0.85rem' }}>
              {(user?.email ?? '?').charAt(0).toUpperCase()}
            </Avatar>
          )}
          <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
            {user?.email}
          </Typography>
          <Button size="small" onClick={logout}>
            Log Out
          </Button>
        </Box>
      </Toolbar>
    </AppBar>
  );
}
