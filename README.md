# The Crate — Album Collection

A React + TypeScript app for managing your album collection, backed by
Firebase (Auth + Firestore + Storage). Built with Material UI.

## Stack

- **React 18 + TypeScript + Vite** — app shell and tooling
- **Firebase Auth** — email/password and Google sign-in
- **Firestore** — stores album records (title, artist, year, genre, notes)
- **Firebase Storage** — stores uploaded cover images
- **Material UI (MUI) v6** — component library, with a custom "record crate" theme

## 1. Create a Firebase project

1. Go to the [Firebase console](https://console.firebase.google.com/) and create a new project.
2. In the project, go to **Build > Authentication > Get started**.
   - Enable **Email/Password**.
   - Enable **Google** (set a support email when prompted).
3. Go to **Build > Firestore Database > Create database**. Start in production mode (we'll add rules below). Pick any region close to you.
4. Go to **Build > Storage > Get started**. Use the default bucket. Start in production mode.
5. Go to **Project settings > General**, scroll to "Your apps", click the web icon (`</>`) to register a web app. Copy the config values shown — you'll need them in step 3 below.

## 2. Firestore & Storage security rules

These rules make sure each user can only read/write their own albums and cover images.

**Firestore rules** (Firestore Database > Rules):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /albums/{albumId} {
      allow read, update, delete: if request.auth != null && request.auth.uid == resource.data.userId;
      allow create: if request.auth != null && request.auth.uid == request.resource.data.userId;
    }

    match /wishlist/{itemId} {
      // The owner can always read/write their own items. Anyone — even
      // signed out — can read items belonging to a user who has turned
      // sharing on (see shareSettings below).
      allow read: if (request.auth != null && request.auth.uid == resource.data.userId)
                  || isWishlistPublic(resource.data.userId);
      allow update, delete: if request.auth != null && request.auth.uid == resource.data.userId;
      allow create: if request.auth != null && request.auth.uid == request.resource.data.userId;
    }

    match /shareSettings/{uid} {
      // Public read so the /shared/:userId page can check the flag before
      // anyone is logged in. Only the owner can change their own setting.
      allow read: if true;
      allow write: if request.auth != null && request.auth.uid == uid;
    }

    function isWishlistPublic(uid) {
      return exists(/databases/$(database)/documents/shareSettings/$(uid)) &&
             get(/databases/$(database)/documents/shareSettings/$(uid)).data.wishlistPublic == true;
    }
  }
}
```

**Storage rules** (Storage > Rules) — album covers stay private to the owner; wishlist cover art is readable by anyone, since it's just album artwork and sharing a wishlist implies sharing the pictures on it:

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /covers/{userId}/{fileName} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /wishlist-covers/{userId}/{fileName} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

## 3. Configure your local environment

```bash
cp .env.example .env
```

Fill in `.env` with the config values from step 1.5 (Project settings > General > Your apps):

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

## 4. Install and run

```bash
npm install
npm run dev
```

Open the local URL Vite prints (usually `http://localhost:5173`). Sign up with email/password or Google, then start adding albums.

## 5. Publish it publicly (Firebase Hosting)

This project already includes `firebase.json` (hosting config, pointed at
`dist/`, with single-page-app rewrites) and `.firebaserc` (project alias).
You just need to point `.firebaserc` at your real project and deploy.

```bash
# 1. Install the Firebase CLI (one-time)
npm install -g firebase-tools

# 2. Log into your Google account
firebase login

# 3. Edit .firebaserc — replace YOUR-FIREBASE-PROJECT-ID with your real
#    project ID (find it in Project settings > General > Project ID)

# 4. Build the production bundle
npm run build

# 5. Deploy
firebase deploy --only hosting
```

The CLI will print a live URL, something like
`https://your-project-id.web.app` — that's your shareable public link.

**One more thing before sharing it widely:** the app is currently configured
so any visitor can sign up for an account (email/password or Google) and see
*their own* empty collection — they can't see your albums, since Firestore
rules scope everything to `request.auth.uid`. If you want it to be *just
your* collection and nobody else's, either:
- Don't share the link widely (treat it as personal), or
- In Firebase Console > Authentication > Settings, disable public sign-up
  and manually add only the email addresses you want to allow.

## Project structure

```
src/
  components/      UI components (Header, AlbumCard, AlbumDialog, etc.)
  contexts/         AuthContext — wraps Firebase Auth state
  hooks/            useAlbums — all Firestore + Storage CRUD logic
  types/            Album TypeScript types
  theme.ts          Custom MUI theme ("record crate" visual identity)
  firebase.ts       Firebase SDK initialization
  App.tsx           Top-level routing between login and the collection view
```

## How the data flows (for learning purposes)

- **Auth**: `AuthContext` subscribes to `onAuthStateChanged` once, at the top of the app, and exposes `user` everywhere via `useAuth()`. No component talks to `firebase/auth` directly except this context.
- **Albums & Wishlist**: `useAlbums(userId)` and `useWishlist(userId)` each open a live Firestore listener (`onSnapshot`) scoped to the current user, against the `albums` and `wishlist` collections respectively, so adds/edits/deletes from any device reflect immediately — no manual refetching.
- **Cover images**: uploaded to Storage under `covers/{userId}/...` (albums) or `wishlist-covers/{userId}/...` (wishlist), with the resulting download URL saved on the Firestore document. When you replace or delete a cover, the old Storage file is cleaned up too, so you don't accumulate orphaned files.
- **"Got It!" promotion**: when you mark a wishlist item as obtained, it's inserted into the `albums` collection re-using the already-uploaded cover (no second upload), then removed from `wishlist` — the Storage file is *not* deleted in this case, since the new album doc now references it.
- **Public wishlist sharing**: clicking "Share" on the Wishlist tab toggles a `wishlistPublic` flag on a `shareSettings/{yourUserId}` doc. When it's on, anyone with the link `/shared/{yourUserId}` can view a read-only version of your wishlist — no login required — without ever seeing your main collection or being able to edit/delete anything. Turning the toggle off revokes access immediately, since every read re-checks the flag.

## A note on the share link

The `/shared/{userId}` route is handled by a tiny bit of manual routing in
`main.tsx` rather than a router library — no extra setup needed. It also
works out of the box with the Firebase Hosting config already in this repo,
since the catch-all rewrite (`"source": "**"` → `index.html`) sends that
path to the app just like any other route.

Your Firebase **user ID** is visible in the share URL. That's intentional
and not a security gap — sharing only works because of the explicit
`wishlistPublic` flag, not because the ID is hidden. Turning the toggle off
makes the link stop working immediately, even if someone still has it saved.

## Ideas for next steps

- Add Playwright end-to-end tests for the add/edit/delete/"Got It!" flows (great pairing with what you're already learning!)
- Add pagination or infinite scroll once your collection grows past a screenful
- Add a "sort by year/artist/priority" control next to the search box
- Add drag-to-reorder, or a "favorite" flag on albums
- Add a price field to wishlist items and a running "total to budget for" sum
