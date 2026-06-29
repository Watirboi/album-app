import { useEffect, useState } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';

const SHARE_SETTINGS_COLLECTION = 'shareSettings';

export function useShareSettings(userId: string) {
  const [wishlistPublic, setWishlistPublic] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getDoc(doc(db, SHARE_SETTINGS_COLLECTION, userId))
      .then((snap) => {
        if (cancelled) return;
        setWishlistPublic(snap.exists() ? !!snap.data().wishlistPublic : false);
      })
      .catch((err) => {
        console.warn('Failed to load share settings (this is normal if not yet created):', err.code);
        if (cancelled) return;
        setWishlistPublic(false);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  async function setWishlistPublicFlag(value: boolean) {
    try {
      await setDoc(doc(db, SHARE_SETTINGS_COLLECTION, userId), { wishlistPublic: value }, { merge: true });
      setWishlistPublic(value);
    } catch (err) {
      console.error('Failed to update share settings:', err);
      throw err;
    }
  }

  const shareUrl = `${window.location.origin}/shared/${userId}`;

  return { wishlistPublic, loading, setWishlistPublicFlag, shareUrl };
}
