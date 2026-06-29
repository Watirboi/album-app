import type { Track } from '../types/album';

const MUSICBRAINZ_API = 'https://musicbrainz.org/ws/2';
const COVER_ART_API = 'https://coverartarchive.org';

export interface MBAlbum {
  id: string;
  title: string;
  'artist-credit': Array<{
    artist: { name: string };
  }>;
  'first-release-date': string;
}

export interface MBSearchResult {
  releases: MBAlbum[];
}

export interface MBRelease {
  id: string;
  title: string;
  'artist-credit': Array<{
    artist: { name: string };
  }>;
  date: string;
  media: Array<{
    tracks: Array<{
      position: string;
      title: string;
      length?: number;
    }>;
  }>;
}

export async function searchMusicBrainz(query: string): Promise<MBAlbum[]> {
  const searchQuery = encodeURIComponent(query);
  const response = await fetch(
    `${MUSICBRAINZ_API}/release?query=${searchQuery}&fmt=json&limit=50`,
    {
      headers: {
        'User-Agent': 'Album-Collection (https://github.com/yourusername/album-collection)',
      },
    }
  );

  if (!response.ok) throw new Error('Failed to search MusicBrainz');

  const data: MBSearchResult = await response.json();
  return data.releases || [];
}

export async function fetchMusicBrainzRelease(releaseId: string): Promise<MBRelease> {
  // Fetch with recordings included to get track data
  const response = await fetch(
    `${MUSICBRAINZ_API}/release/${releaseId}?fmt=json&inc=recordings`,
    {
      headers: {
        'User-Agent': 'Album-Collection (https://github.com/yourusername/album-collection)',
      },
    }
  );

  if (!response.ok) throw new Error('Failed to fetch release details');
  const data = await response.json();

  console.log('MusicBrainz API response:', data);

  // Ensure media structure exists for track extraction
  if (!data.media) {
    data.media = [];
  }

  return data;
}

export async function fetchCoverArt(releaseId: string): Promise<string | null> {
  try {
    const response = await fetch(`${COVER_ART_API}/release/${releaseId}/front-500`, {
      method: 'HEAD',
    });

    if (response.ok) {
      return `${COVER_ART_API}/release/${releaseId}/front-500`;
    }
  } catch (err) {
    console.debug('Cover art not available for release', releaseId);
  }
  return null;
}

export function extractTracksFromRelease(release: MBRelease): Track[] {
  const tracks: Track[] = [];

  console.log('extractTracksFromRelease - release:', release);

  // Check if media array exists and has items
  if (!release.media || release.media.length === 0) {
    console.warn('No media data in release');
    return tracks;
  }

  const firstMedia = release.media[0];
  console.log('First media:', firstMedia);

  // Check if tracks exist in the first media
  if (!firstMedia.tracks) {
    console.warn('No tracks property in first media');
    console.log('Media keys:', Object.keys(firstMedia));
    return tracks;
  }

  if (firstMedia.tracks.length === 0) {
    console.warn('Tracks array is empty');
    return tracks;
  }

  // Extract tracks, handling various possible formats
  firstMedia.tracks.forEach((track, idx) => {
    console.log(`Processing track ${idx}:`, track);

    // Handle both direct track objects and recording-based objects
    const position = typeof track.position === 'string'
      ? parseInt(track.position, 10)
      : (track.position as unknown as number);

    const title = track.title || '';

    if (title) {
      const trackObj: Track = {
        position,
        title,
      };

      // Only include duration if it's a valid number (Firebase doesn't allow undefined)
      if (track.length && typeof track.length === 'number') {
        trackObj.duration = track.length;
      }

      tracks.push(trackObj);
    }
  });

  console.log('Extracted tracks:', tracks);
  return tracks;
}

export function getArtistName(album: MBAlbum | MBRelease): string {
  if (!album['artist-credit'] || album['artist-credit'].length === 0) {
    return 'Unknown Artist';
  }
  return album['artist-credit']
    .map((ac) => ac.artist.name)
    .join(', ');
}

export function getYearFromDate(dateString: string): number {
  const year = parseInt(dateString.split('-')[0], 10);
  return isNaN(year) ? new Date().getFullYear() : year;
}
