# Device Features React Native

A React Native Travel Diary App built with Expo and TypeScript.

## Features

- Home screen with `FlatList` of saved travel entries
- Add Travel Entry screen with camera capture
- Automatic reverse geocoding after taking a picture
- Local push notification after saving an entry
- AsyncStorage persistence for entries and theme mode
- Dark mode and light mode toggle
- Validation for missing permissions, missing photo, missing address, and save failures
- Remove button for each saved travel entry
- Unsaved draft is cleared when leaving the Add Travel Entry screen

## Tech Stack

- Expo
- React Native
- TypeScript
- `expo-image-picker`
- `expo-location`
- `expo-notifications`
- `@react-native-async-storage/async-storage`
- React Navigation Native Stack

## Folder Structure

```text
src/
  components/
  constants/
  contexts/
  screens/
  services/
  types/
```

## Run the App

```bash
npm install
npm start
```

Then open the app in Expo Go or an emulator/device.
