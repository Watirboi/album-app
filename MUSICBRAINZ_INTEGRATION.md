# MusicBrainz Integration

## Overview
Re-added the ability to upload/fetch cover photos and track listings from MusicBrainz for both albums and wishlist items.

## Features Implemented

### 1. **Album Dialog - MusicBrainz Search**
- Added a search field in the "Add Album" and "Edit Album" dialogs
- Users can search for albums by typing "Artist - Album Name"
- Search results show album title, artist, and release date
- Clicking a result auto-populates:
  - Album title
  - Artist name
  - Release year
  - **Cover art from Cover Art Archive** (if available)
  - **Complete track listing** with track numbers, titles, and durations

### 2. **Wishlist Dialog - MusicBrainz Search**
- Same MusicBrainz search functionality available in wishlist items
- Auto-populate wishlist item details from MusicBrainz
- Fetch cover art and track listings just like albums

### 3. **Track Listings Display**
- Albums and wishlist items now store track information
- Track listings appear as an expandable section on cards
- Shows track number, title, and duration (mm:ss format)
- Expandable via arrow icon - click to show/hide tracks

### 4. **Cover Art from MusicBrainz**
- When a user selects a MusicBrainz result, cover art is automatically fetched from Cover Art Archive
- Displays as the album/wishlist item cover photo
- User can still manually upload their own cover if needed

## Technical Changes

### New Files
- `src/utils/musicbrainz.ts` - MusicBrainz API client and utilities

### Updated Types
- `Album` and `WishlistItem` interfaces now include optional `tracks: Track[]` field
- New `Track` interface with: `position`, `title`, and optional `duration`

### Updated Components
- `AlbumDialog.tsx` - Added MusicBrainz search UI and handlers
- `WishlistDialog.tsx` - Added MusicBrainz search UI and handlers
- `AlbumCard.tsx` - Display expandable track listings
- `WishlistCard.tsx` - Display expandable track listings

### Updated Hooks
- `useAlbums.ts` - Save/update tracks in Firestore
- `useWishlist.ts` - Save/update tracks in Firestore

### Updated Types
- `src/types/album.ts` - Added Track interface and tracks field to Album
- `src/types/wishlist.ts` - Added tracks field to WishlistItem

## API Integrations

### MusicBrainz Web Service (https://musicbrainz.org/ws/2)
- Search endpoint: `/release?query=...`
- Release details: `/release/{id}?inc=recordings`
- Returns album metadata including track listings

### Cover Art Archive (https://coverartarchive.org)
- Retrieves album cover art from MusicBrainz data
- URL format: `/release/{release_id}/front-500`
- Returns HTTP 307 redirect or 200 with image data

## Usage

### For Albums:
1. Click "Add Album" button
2. In the dialog, type into "Search MusicBrainz" field (e.g., "Pink Floyd Dark Side Moon")
3. Click on a result from the dropdown
4. Album details, cover art, and track listing are auto-populated
5. Review and modify as needed
6. Click "Add Album" to save

### For Wishlist:
1. Click "Add to Wishlist" button
2. Follow same steps as albums
3. All MusicBrainz data is fetched and stored

### Viewing Tracks:
- On album/wishlist cards, click the expand arrow icon to show/hide track listing
- Tracks display with number, title, and duration

## Fallback & Manual Entry
- If MusicBrainz search is not used, users can still manually enter all data
- Manual cover upload is always available as an alternative
- Track listings are optional and can be omitted

## Browser Compatibility
- Requires modern browser with fetch API support
- Works on all major browsers (Chrome, Firefox, Safari, Edge)
