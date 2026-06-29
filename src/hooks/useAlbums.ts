import { useEffect, useState } from 'react';
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { db, storage } from '../firebase';
import type { Album, AlbumFormValues } from '../types/album';

const ALBUMS_COLLECTION = 'albums';

// Remove undefined values from an object (Firestore doesn't allow undefined)
function cleanData(obj: Record<string, unknown>) {
  const cleaned = Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined)
  );
  // Log any undefined values for debugging
  Object.entries(obj).forEach(([k, v]) => {
    if (v === undefined) {
      console.warn(`Field "${k}" is undefined - removing from save data`);
    }
  });
  return cleaned;
}

export function useAlbums(userId: string | undefined) {
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setAlbums([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const q = query(
      collection(db, ALBUMS_COLLECTION),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
    );

    // onSnapshot gives us a live subscription — edits/deletes from any tab
    // show up immediately without a manual refetch.
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const results: Album[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Album, 'id'>),
        }));
        setAlbums(results);
        setLoading(false);
        setError(null);
      },
      (err) => {
        console.error('Failed to load albums', err);
        setError('Could not load your albums. Please try again.');
        setLoading(false);
      },
    );

    return unsubscribe;
  }, [userId]);

  async function uploadCover(userId: string, file: File): Promise<{ url: string; path: string }> {
    const path = `covers/${userId}/${Date.now()}-${file.name}`;
    const storageRef = ref(storage, path);
    await uploadBytes(storageRef, file);
    const url = await getDownloadURL(storageRef);
    return { url, path };
  }

  async function createAlbum(
    userId: string,
    values: AlbumFormValues,
    coverFile: File | null,
    fetchedCoverUrl?: string | null,
  ): Promise<void> {
    let coverUrl: string | undefined;
    let coverStoragePath: string | undefined;

    if (coverFile) {
      const uploaded = await uploadCover(userId, coverFile);
      coverUrl = uploaded.url;
      coverStoragePath = uploaded.path;
    } else if (fetchedCoverUrl) {
      // Use the fetched cover URL from MusicBrainz if no file was uploaded
      coverUrl = fetchedCoverUrl;
    }

    const albumData = cleanData({
      title: values.title,
      artist: values.artist,
      year: values.year,
      genre: values.genre,
      notes: values.notes || '',
      tracks: values.tracks ?? [],
      coverUrl: coverUrl ?? null,
      coverStoragePath: coverStoragePath ?? null,
      userId,
      createdAt: serverTimestamp(),
    });

    console.log('Creating album with data:', albumData);

    try {
      await addDoc(collection(db, ALBUMS_COLLECTION), albumData);
    } catch (err) {
      console.error('Failed to create album:', err);
      throw err;
    }
  }

  /**
   * Creates an album from already-known field values and an optional
   * already-uploaded cover (URL + storage path). Used when promoting a
   * wishlist item into the real collection — the cover image was already
   * uploaded once, so there's no need to upload it again.
   */
  async function createAlbumFromExisting(
    userId: string,
    values: AlbumFormValues,
    coverUrl?: string,
    coverStoragePath?: string,
  ): Promise<void> {
    await addDoc(collection(db, ALBUMS_COLLECTION), cleanData({
      title: values.title,
      artist: values.artist,
      year: values.year,
      genre: values.genre,
      notes: values.notes || '',
      tracks: values.tracks ?? [],
      coverUrl: coverUrl ?? null,
      coverStoragePath: coverStoragePath ?? null,
      userId,
      createdAt: serverTimestamp(),
    }));
  }

  async function updateAlbum(
    album: Album,
    values: AlbumFormValues,
    coverFile: File | null,
    fetchedCoverUrl?: string | null,
  ): Promise<void> {
    let coverUrl = album.coverUrl;
    let coverStoragePath = album.coverStoragePath;

    if (coverFile) {
      // Replace the old cover: upload the new one, then clean up the old
      // file in Storage so we don't accumulate orphaned images.
      const uploaded = await uploadCover(album.userId, coverFile);
      if (album.coverStoragePath) {
        await deleteObject(ref(storage, album.coverStoragePath)).catch(() => {
          // Old file may already be gone — not worth failing the update over.
        });
      }
      coverUrl = uploaded.url;
      coverStoragePath = uploaded.path;
    } else if (fetchedCoverUrl && !album.coverUrl) {
      // Use the fetched cover URL if no file was uploaded and there's no existing cover
      coverUrl = fetchedCoverUrl;
      coverStoragePath = undefined;
    }

    const updateData = cleanData({
      title: values.title,
      artist: values.artist,
      year: values.year,
      genre: values.genre,
      notes: values.notes || '',
      tracks: values.tracks ?? [],
      coverUrl: coverUrl ?? null,
      coverStoragePath: coverStoragePath ?? null,
    });

    console.log('Updating album with data:', updateData);

    try {
      await updateDoc(doc(db, ALBUMS_COLLECTION, album.id), updateData);
    } catch (err) {
      console.error('Failed to update album:', err);
      throw err;
    }
  }

  async function removeAlbum(album: Album): Promise<void> {
    await deleteDoc(doc(db, ALBUMS_COLLECTION, album.id));
    if (album.coverStoragePath) {
      await deleteObject(ref(storage, album.coverStoragePath)).catch(() => {
        // Non-fatal: the Firestore record is gone either way.
      });
    }
  }

  return { albums, loading, error, createAlbum, createAlbumFromExisting, updateAlbum, removeAlbum };
}
