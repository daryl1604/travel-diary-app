import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';

import { useAsyncStorage } from '../contexts/AsyncStorageContext';
import { ThemedDialog, useTheme } from '../contexts/ThemeContext';
import {
  getCurrentCoordinates,
  getFormattedAddress,
  requestLocationPermission,
} from '../services/location';
import { RootStackParamList } from '../types/navigation';
import { LocationCoords } from '../types/travelEntry';

type Props = NativeStackScreenProps<RootStackParamList, 'AddTravelEntryScreen'>;

type DialogAction = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
};


export function AddTravelEntryScreen({ navigation }: Props) {
  const { theme, toggleTheme } = useTheme();
  const { addTravelEntry } = useAsyncStorage();
  const insets = useSafeAreaInsets();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [coords, setCoords] = useState<LocationCoords | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [isFetchingAddress, setIsFetchingAddress] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [dialogTitle, setDialogTitle] = useState('');
  const [dialogMessage, setDialogMessage] = useState('');
  const [dialogActions, setDialogActions] = useState<DialogAction[]>([]);

  const resetDraft = useCallback(() => {
    setImageUri(null);
    setAddress('');
    setDescription('');
    setCoords(null);
    setErrorMessage('');
    setIsFetchingAddress(false);
    setIsSaving(false);
  }, []);

  function closeDialog() {
    setDialogVisible(false);
  }

  function openDialog(title: string, message: string, actions: DialogAction[]) {
    setDialogTitle(title);
    setDialogMessage(message);
    setDialogActions(actions);
    setDialogVisible(true);
  }

  function leaveScreen() {
    resetDraft();

    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }

    navigation.replace('HomeScreen');
  }

  const handleBack = useCallback(() => {
    const hasDraftChanges = Boolean(imageUri || address.trim() || description.trim() || coords);

    if (hasDraftChanges && !isSaving && !isFetchingAddress) {
      openDialog('Unsaved entry', 'You have unsaved changes. Leave this screen and discard them?', [
        {
          label: 'Stay',
          onPress: closeDialog,
          variant: 'secondary',
        },
        {
          label: 'Discard',
          onPress: () => {
            closeDialog();
            leaveScreen();
          },
          variant: 'danger',
        },
      ]);
      return;
    }

    leaveScreen();
  }, [address, coords, description, imageUri, isFetchingAddress, isSaving, navigation, resetDraft]);

  useFocusEffect(
    useCallback(() => {
      return () => {
        resetDraft();
        closeDialog();
      };
    }, [resetDraft])
  );

  async function takePicture() {
    if (isFetchingAddress || isSaving) {
      return;
    }

    setErrorMessage('');

    const cameraPermission = await ImagePicker.requestCameraPermissionsAsync();

    if (cameraPermission.status !== 'granted') {
      setErrorMessage('Camera permission is required to take a travel photo.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 1,
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
    });

    if (result.canceled || !result.assets.length) {
      setErrorMessage('Picture capture was cancelled.');
      return;
    }

    const nextImageUri = result.assets[0].uri?.trim();

    if (!nextImageUri) {
      setErrorMessage('A valid image could not be created. Please try again.');
      return;
    }

    setImageUri(nextImageUri);
    await fetchAddress();
  }

  async function fetchAddress() {
    setIsFetchingAddress(true);
    setAddress('');

    const hasLocationPermission = await requestLocationPermission();

    if (!hasLocationPermission) {
      setIsFetchingAddress(false);
      setCoords(null);
      setErrorMessage('Location permission is required to fetch the current address.');
      return;
    }

    try {
      const currentCoords = await getCurrentCoordinates();
      const currentAddress = await getFormattedAddress(currentCoords);

      if (!currentAddress.trim()) {
        throw new Error('Empty address returned.');
      }

      setCoords(currentCoords);
      setAddress(currentAddress.trim());
    } catch (error) {
      console.error(error);
      setCoords(null);
      setErrorMessage('Unable to get the current address. Please try again.');
    } finally {
      setIsFetchingAddress(false);
    }
  }

  async function handleSave() {
    if (isSaving || isFetchingAddress) {
      return;
    }

    setErrorMessage('');

    if (!imageUri) {
      setErrorMessage('Please take a picture before saving your travel entry.');
      return;
    }

    if (!coords) {
      setErrorMessage('Current location is required before saving your travel entry.');
      return;
    }

    if (!address.trim()) {
      setErrorMessage('A valid address is required before the entry can be saved.');
      return;
    }

    const trimmedDescription = description.trim();


    setIsSaving(true);

    try {
      const result = await addTravelEntry({
        id: Date.now().toString(),
        imageUri,
        address: address.trim(),
        description: trimmedDescription || undefined,
        createdAt: new Date().toISOString(),
        location: coords,
      });

      openDialog('Entry ready', result.message, [
        {
          label: 'Go Home',
          onPress: () => {
            closeDialog();
            navigation.replace('HomeScreen');
          },
          variant: 'primary',
        },
      ]);
    } catch (error) {
      console.error(error);
      setErrorMessage('Failed to save the travel entry. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }

  const saveDisabled = isSaving || isFetchingAddress || !imageUri || !coords || !address.trim();
  const footerSpace = 108 + insets.bottom;

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]} edges={['left', 'right']}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + 8,
            paddingBottom: footerSpace + 24,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View
            style={[
              styles.topHeaderRow,
              {
                backgroundColor: theme.colors.background,
                borderBottomColor: theme.colors.border,
              },
            ]}
          >
            <Text style={[styles.brandTitle, { color: theme.colors.text }]}>Add Travel Entry</Text>

            <Pressable
              onPress={() => {
                void toggleTheme();
              }}
              style={[
                styles.themeToggle,
                {
                  backgroundColor: theme.colors.card,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <Text style={[styles.themeToggleText, { color: theme.colors.text }]}>
                {theme.mode === 'light' ? 'Dark' : 'Light'}
              </Text>
            </Pressable>
          </View>

          <Text style={[styles.screenSubtitle, { color: theme.colors.textMuted }]}>Take a photo, let the app fetch the address, and save it as a new memory.</Text>
        </View>

        <View
          style={[
            styles.previewCard,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              shadowColor: theme.colors.shadow,
            },
          ]}
        >
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.imagePreview} />
          ) : (
            <View style={[styles.placeholder, { backgroundColor: theme.colors.surfaceMuted }]}>
              <Text style={[styles.placeholderTitle, { color: theme.colors.text }]}>No picture selected yet</Text>
              <Text style={[styles.placeholderText, { color: theme.colors.textMuted }]}>Your captured photo will appear here after you take one.</Text>
            </View>
          )}
        </View>

        <Pressable
          disabled={isSaving || isFetchingAddress}
          onPress={() => {
            void takePicture();
          }}
          style={[
            styles.primaryButton,
            {
              backgroundColor:
                isSaving || isFetchingAddress ? theme.colors.border : theme.colors.primary,
              shadowColor: theme.colors.shadow,
            },
          ]}
        >
          <Text
            style={[
              styles.primaryButtonText,
              {
                color:
                  isSaving || isFetchingAddress ? theme.colors.textMuted : theme.colors.primaryText,
              },
            ]}
          >
            {isFetchingAddress ? 'Fetching Address...' : 'Take a Picture'}
          </Text>
        </Pressable>

        <View
          style={[
            styles.infoCard,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <Text style={[styles.sectionLabel, { color: theme.colors.primary }]}>Current Address</Text>

          {isFetchingAddress ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={theme.colors.primary} />
              <Text style={[styles.infoText, { color: theme.colors.text }]}>Loading your current address...</Text>
            </View>
          ) : (
            <Text style={[styles.infoText, { color: theme.colors.text }]}>
              {address || 'The current address will appear here after you take a picture.'}
            </Text>
          )}

          {coords ? (
            <Text style={[styles.coordsText, { color: theme.colors.textMuted }]}>
              Latitude: {coords.latitude.toFixed(5)} | Longitude: {coords.longitude.toFixed(5)}
            </Text>
          ) : null}
        </View>

        <View
          style={[
            styles.infoCard,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <Text style={[styles.sectionLabel, { color: theme.colors.primary }]}>Journal Entry</Text>

          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Write about this memory (optional)"
            placeholderTextColor={theme.colors.textMuted}
            multiline
            textAlignVertical="top"
            style={[
              styles.descriptionInput,
              {
                color: theme.colors.text,
                backgroundColor: theme.colors.background,
              },
            ]}
          />
        </View>

        {errorMessage ? (
          <View
            style={[
              styles.errorBox,
              {
                backgroundColor: theme.mode === 'light' ? '#fff1eb' : '#402116',
                borderColor: theme.colors.danger,
              },
            ]}
          >
            <Text style={[styles.errorText, { color: theme.colors.danger }]}>{errorMessage}</Text>
          </View>
        ) : null}
      </ScrollView>

      <View
        style={[
          styles.footerBar,
          {
            backgroundColor: theme.colors.background,
            paddingBottom: insets.bottom + 10,
            shadowColor: theme.colors.shadow,
          },
        ]}
      >
        <Pressable
          onPress={handleBack}
          style={[
            styles.secondaryButton,
            {
              backgroundColor: theme.colors.surface,
            },
          ]}
        >
          <Text style={[styles.secondaryButtonText, { color: theme.colors.text }]}>Back</Text>
        </Pressable>

        <Pressable
          disabled={saveDisabled}
          onPress={() => {
            void handleSave();
          }}
          style={[
            styles.footerPrimaryButton,
            {
              backgroundColor: saveDisabled ? theme.colors.border : theme.colors.primary,
              borderColor: saveDisabled ? theme.colors.border : theme.colors.primaryText,
            },
          ]}
        >
          <Text
            style={[
              styles.primaryButtonText,
              {
                color: saveDisabled ? theme.colors.textMuted : theme.colors.primaryText,
              },
            ]}
          >
            {isSaving ? 'Saving...' : 'Save Entry'}
          </Text>
        </Pressable>
      </View>

      <ThemedDialog
        visible={dialogVisible}
        title={dialogTitle}
        message={dialogMessage}
        theme={theme}
        actions={dialogActions}
        onRequestClose={closeDialog}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    gap: 16,
  },
  header: {
    gap: 16,
    marginBottom: 4,
  },
  topHeaderRow: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brandTitle: {
    flex: 1,
    fontSize: 26,
    fontWeight: '800',
    lineHeight: 30,
    letterSpacing: -0.2,
  },
  screenSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    maxWidth: '90%',
  },
  themeToggle: {
    height: 38,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 16,
    minWidth: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeToggleText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0,
  },
  previewCard: {
    borderRadius: 24,
    borderWidth: 2,
    overflow: 'hidden',
    alignSelf: 'center',
    width: '92%',
    shadowOffset: {
      width: 0,
      height: 12,
    },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 5,
  },
  placeholder: {
    minHeight: 260,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 10,
  },
  placeholderTitle: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  placeholderText: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 20,
  },
  imagePreview: {
    width: '100%',
    height: 260,
  },
  primaryButton: {
    minHeight: 56,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 3,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  infoCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    gap: 10,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  infoText: {
    fontSize: 15,
    lineHeight: 23,
  },
  coordsText: {
    fontSize: 13,
    lineHeight: 19,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  descriptionInput: {
    minHeight: 96,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    lineHeight: 22,
  },
  errorBox: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
  },
  errorText: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  footerBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: 12,
    paddingTop: 12,
    paddingHorizontal: 20,
    shadowOffset: {
      width: 0,
      height: -10,
    },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 10,
  },
  secondaryButton: {
    flex: 1,
    minHeight: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  footerPrimaryButton: {
    flex: 1.35,
    minHeight: 54,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
});
