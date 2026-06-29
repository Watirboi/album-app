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
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from '../firebase';
import type { WishlistItem, WishlistFormValues } from '../types/wishlist';

const WISHLIST_COLLECTION = 'wishlist';

// Remove undefined values from an object (Firestore doesn't allow undefined)
function cleanData(obj: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));
}

export function useWishlist(userId: string | undefined) {
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setItems([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const q = query(
      collection(db, WISHLIST_COLLECTION),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const results: WishlistItem[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<WishlistItem, 'id'>),
        }));
        setItems(results);
        setLoading(false);
        setError(null);
      },
      (err) => {
        console.error('Failed to load wishlist', err);
        setError('Could not load your wishlist. Please try again.');
        setLoading(false);
      },
    );

    return unsubscribe;
  }, [userId]);

  async function uploadCover(userId: string, file: File): Promise<{ url: string; path: string }> {
    const path = `wishlist-covers/${userId}/${Date.now()}-${file.name}`;
    const storageRef = ref(storage, path);
    await uploadBytes(storageRef, file);
    const url = await getDownloadURL(storageRef);
    return { url, path };
  }

  async function createWishlistItem(
    userId: string,
    values: WishlistFormValues,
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

    const itemData = cleanData({
      title: values.title,
      artist: values.artist,
      year: values.year,
      genre: values.genre,
      priority: values.priority,
      notes: values.notes || '',
      tracks: values.tracks ?? [],
      coverUrl: coverUrl ?? null,
      coverStoragePath: coverStoragePath ?? null,
      userId,
      createdAt: serverTimestamp(),
    });

    console.log('Creating wishlist item with data:', itemData);

    try {
      await addDoc(collection(db, WISHLIST_COLLECTION), itemData);
    } catch (err) {
      console.error('Failed to create wishlist item:', err);
      throw err;
    }
  }

  async function updateWishlistItem(
    item: WishlistItem,
    values: WishlistFormValues,
    coverFile: File | null,
    fetchedCoverUrl?: string | null,
  ): Promise<void> {
    let coverUrl = item.coverUrl;
    let coverStoragePath = item.coverStoragePath;

    if (coverFile) {
      const uploaded = await uploadCover(item.userId, coverFile);
      if (item.coverStoragePath) {
        await deleteObject(ref(storage, item.coverStoragePath)).catch(() => {});
      }
      coverUrl = uploaded.url;
      coverStoragePath = uploaded.path;
    } else if (fetchedCoverUrl && !item.coverUrl) {
      // Use the fetched cover URL if no file was uploaded and there's no existing cover
      coverUrl = fetchedCoverUrl;
      coverStoragePath = undefined;
    }

    const updateData = cleanData({
      title: values.title,
      artist: values.artist,
      year: values.year,
      genre: values.genre,
      priority: values.priority,
      notes: values.notes || '',
      tracks: values.tracks ?? [],
      coverUrl: coverUrl ?? null,
      coverStoragePath: coverStoragePath ?? null,
    });

    console.log('Updating wishlist item with data:', updateData);

    try {
      await updateDoc(doc(db, WISHLIST_COLLECTION, item.id), updateData);
    } catch (err) {
      console.error('Failed to update wishlist item:', err);
      throw err;
    }
  }

  /**
   * Removes a wishlist item. Pass keepStorageFile=true when the item is
   * being "promoted" into the real album collection — the cover image is
   * being handed off to the new album doc, not discarded.
   */
  async function removeWishlistItem(item: WishlistItem, keepStorageFile = false): Promise<void> {
    await deleteDoc(doc(db, WISHLIST_COLLECTION, item.id));
    if (item.coverStoragePath && !keepStorageFile) {
      await deleteObject(ref(storage, item.coverStoragePath)).catch(() => {});
    }
  }

  return {
    items,
    loading,
    error,
    createWishlistItem,
    updateWishlistItem,
    removeWishlistItem,
  };
}
