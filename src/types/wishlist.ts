import type { Timestamp } from 'firebase/firestore';
import type { Track } from './album';

export interface WishlistItem {
  id: string;
  title: string;
  artist: string;
  year?: number;
  genre: string;
  priority: (typeof PRIORITIES)[number];
  notes?: string;
  coverUrl?: string;
  coverStoragePath?: string;
  tracks?: Track[];
  userId: string;
  createdAt: Timestamp;
}

export interface WishlistFormValues {
  title: string;
  artist: string;
  year: number;
  genre: string;
  priority: (typeof PRIORITIES)[number];
  notes: string;
  tracks?: Track[];
}

export const PRIORITIES = ['Low', 'Medium', 'High'] as const;
