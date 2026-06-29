import { useState } from 'react';
import {
  collection,
  getDocs,
  query,
  where,
  updateDoc,
  doc,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  searchMusicBrainz,
  fetchMusicBrainzRelease,
  extractTracksFromRelease,
  fetchCoverArt,
} from '../utils/musicbrainz';
import type { Album } from '../types/album';

interface MigrationProgress {
  current: number;
  total: number;
  status: string;
  error?: string;
}

export function useMigrateAlbumTracks(userId: string) {
  const [migrating, setMigrating] = useState(false);
  const [progress, setProgress] = useState<MigrationProgress | null>(null);

  async function migrateAlbumTracks() {
    setMigrating(true);
    setProgress({ current: 0, total: 0, status: 'Loading albums...' });

    try {
      // Fetch all albums for this user
      const albumsRef = collection(db, 'albums');
      const q = query(albumsRef, where('userId', '==', userId));
      const snapshot = await getDocs(q);

      const albums = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Album[];

      setProgress({ current: 0, total: albums.length, status: 'Starting migration...' });

      let successCount = 0;
      let skipCount = 0;

      // Process each album
      for (let i = 0; i < albums.length; i++) {
        const album = albums[i];

        // Skip if album already has tracks
        if (album.tracks && album.tracks.length > 0) {
          skipCount++;
          setProgress({
            current: i + 1,
            total: albums.length,
            status: `Skipping "${album.title}" (already has tracks)`,
          });
          continue;
        }

        setProgress({
          current: i + 1,
          total: albums.length,
          status: `Fetching tracks for "${album.title}"...`,
        });

        try {
          // Search for the album on MusicBrainz
          const searchQuery = `${album.artist} ${album.title}`;
          const results = await searchMusicBrainz(searchQuery);

          if (results.length === 0) {
            console.warn(`No MusicBrainz results for "${album.title}"`);
            continue;
          }

          // Use the first result
          const mbAlbum = results[0];

          // Fetch full release details
          const release = await fetchMusicBrainzRelease(mbAlbum.id);

          // Extract tracks
          const tracks = extractTracksFromRelease(release);

          if (tracks.length === 0) {
            console.warn(`No tracks found for "${album.title}"`);
            continue;
          }

          // Fetch cover art
          const coverUrl = await fetchCoverArt(mbAlbum.id);

          // Prepare update data
          const updateData: Record<string, unknown> = { tracks };

          // Only update cover art if it doesn't already exist and we fetched a new one
          if (!album.coverUrl && coverUrl) {
            updateData.coverUrl = coverUrl;
          }

          // Update the album in Firestore
          await updateDoc(doc(db, 'albums', album.id), updateData);

          successCount++;
          console.log(`✓ Updated "${album.title}" with ${tracks.length} tracks`);
        } catch (err) {
          console.error(`✗ Failed to migrate "${album.title}":`, err);
        }
      }

      setProgress({
        current: albums.length,
        total: albums.length,
        status: `Migration complete! ${successCount} albums updated, ${skipCount} skipped, ${albums.length - successCount - skipCount} failed.`,
      });
    } catch (err) {
      console.error('Migration failed:', err);
      setProgress((prev) => ({
        ...prev!,
        error: `Migration failed: ${err instanceof Error ? err.message : 'Unknown error'}`,
      }));
    } finally {
      setMigrating(false);
    }
  }

  return {
    migrating,
    progress,
    migrateAlbumTracks,
  };
}
