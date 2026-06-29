# Album App - Mobile Setup Guide

This project has been configured with Capacitor to build native Android and iOS mobile apps from the existing React web codebase.

## Prerequisites

### For Android Development
1. **Java Development Kit (JDK)** - Version 11 or higher
   - Install via Homebrew: `brew install openjdk@11`
   - Set JAVA_HOME: `export JAVA_HOME=$(/usr/libexec/java_home -v 11)`

2. **Android Studio** - Latest version
   - Download from: https://developer.android.com/studio
   - Install Android SDK, NDK, and platform tools through Android Studio

3. **Environment Variables**
   ```bash
   export ANDROID_HOME=$HOME/Library/Android/sdk
   export PATH=$ANDROID_HOME/platform-tools:$PATH
   ```

## Building the Android App

### Step 1: Build the Web Assets
```bash
npm run build
```

### Step 2: Sync Web Assets to Android
```bash
npx cap sync android
```

### Step 3: Build the Android APK
```bash
npx cap build android
```

Or, to open in Android Studio for development:
```bash
npx cap open android
```

Then build/run from Android Studio.

## Firebase Configuration on Mobile

The Firebase configuration from `src/firebase.ts` will work on mobile. Ensure your Firebase Firestore rules allow access from the mobile app bundle ID: `com.watirboi.albumapp`

## Testing the App

1. **On Android Emulator:**
   - Open Android Studio → Virtual Device Manager → Create/Launch emulator
   - Build and run from Android Studio

2. **On Physical Device:**
   - Enable USB Debugging on your Android device
   - Connect via USB
   - Run: `npx cap build android` and install the APK

## Useful Capacitor Commands

```bash
# Sync changes (run after building web assets)
npx cap sync android

# Open in Android Studio
npx cap open android

# Build APK
npx cap build android

# View available plugins
npx cap plugin list
```

## Native Features Available

The following Capacitor plugins are installed and ready to use:

- **@capacitor/camera** - Take/select photos from device
- **@capacitor/preferences** - Store app preferences locally

## Notes

- The app is currently configured to access Firebase from the web. Make sure your Firebase security rules allow access from mobile clients.
- When deploying to the Play Store, you'll need a Google Play Developer account and signing certificates.
- For production builds, configure app signing in Android Studio.

## Troubleshooting

**Android SDK not found:**
- Set `ANDROID_HOME` in your shell profile
- Verify Android SDK is installed in Android Studio

**Gradle sync failures:**
- Clean build: `cd android && ./gradlew clean`
- Update gradle: `./gradlew wrapper --gradle-version 8.0`

**Firebase authentication issues on mobile:**
- Ensure your Firebase project is configured to allow your app bundle ID
- Check Firebase console for API key restrictions

## Resources

- [Capacitor Documentation](https://capacitorjs.com/docs)
- [Android Development Setup](https://developer.android.com/docs/quality-guidelines/core-app-quality)
- [Firebase Mobile Setup](https://firebase.google.com/docs/guides/mobile)
