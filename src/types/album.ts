import type { Timestamp } from 'firebase/firestore';

export interface Track {
  position: number;
  title: string;
  duration?: number;
}

export interface Album {
  id: string;
  title: string;
  artist: string;
  year: number;
  genre: string;
  notes?: string;
  coverUrl?: string;
  coverStoragePath?: string;
  tracks?: Track[];
  userId: string;
  createdAt: Timestamp;
}

// Shape used when creating or editing an album, before Firestore assigns
// an id/createdAt. The cover image file is handled separately from the
// rest of the form data because it needs to go to Storage, not Firestore.
export interface AlbumFormValues {
  title: string;
  artist: string;
  year: number;
  genre: string;
  notes: string;
  tracks?: Track[];
}

export const GENRES = [
  'Rock',
  'Pop',
  'Hip-Hop',
  'Jazz',
  'Classical',
  'Electronic',
  'Country',
  'R&B',
  'Metal',
  'Folk',
  'Soundtrack',
  'Other',
] as const;
