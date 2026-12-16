# Cadence — React Native (Android)

Standalone Expo React Native Android version of **Cadence** with on-device SQLite persistence (`expo-sqlite`), categories, priority levels (`high`, `medium`, `low`), search, sorting, and light/dark mode support (`AsyncStorage` + system theme).

## Prerequisites

- Node.js 20+
- Android Studio (with Android SDK & an emulator) or a physical Android device with Expo Go / USB debugging enabled

## Run Locally on Android

```bash
cd mobile
npm install
npx expo start --android
```

To build a native Android development binary directly via Gradle:

```bash
cd mobile
npm install
npx expo run:android
```

## Build an Android APK / AAB (EAS Build)

```bash
npm install -g eas-cli
cd mobile
eas build -p android --profile preview
```
