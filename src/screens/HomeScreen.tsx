import React from 'react';
import {
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAsyncStorage } from '../contexts/AsyncStorageContext';
import { ThemedDialog, useTheme } from '../contexts/ThemeContext';
import { RootStackParamList } from '../types/navigation';
import { TravelEntry } from '../types/travelEntry';

type Props = NativeStackScreenProps<RootStackParamList, 'HomeScreen'>;

type DialogAction = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
};

function getEntryNote(description?: string) {
  const value = description?.trim();

  if (!value || value.toLowerCase() === 'none') {
    return '';
  }

  return value;
}

export function HomeScreen({ navigation }: Props) {
  const { theme, toggleTheme } = useTheme();
  const { entries, removeTravelEntry } = useAsyncStorage();
  const insets = useSafeAreaInsets();
  const footerSpace = 102 + insets.bottom;
  const [dialogVisible, setDialogVisible] = React.useState(false);
  const [dialogTitle, setDialogTitle] = React.useState('');
  const [dialogMessage, setDialogMessage] = React.useState('');
  const [dialogActions, setDialogActions] = React.useState<DialogAction[]>([]);

  function closeDialog() {
    setDialogVisible(false);
  }

  function openDialog(title: string, message: string, actions: DialogAction[]) {
    setDialogTitle(title);
    setDialogMessage(message);
    setDialogActions(actions);
    setDialogVisible(true);
  }

  function confirmRemove(entryId: string) {
    openDialog('Remove entry', 'Do you want to remove this travel memory from your diary?', [
      {
        label: 'Cancel',
        onPress: closeDialog,
        variant: 'secondary',
      },
      {
        label: 'Remove',
        onPress: () => {
          closeDialog();
          void removeTravelEntry(entryId);
        },
        variant: 'danger',
      },
    ]);
  }

  function renderItem({ item }: { item: TravelEntry }) {
    const entryNote = getEntryNote(item.description);

    return (
      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.colors.card,
            borderColor: theme.colors.border,
            shadowColor: theme.colors.shadow,
          },
        ]}
      >
        <Image source={{ uri: item.imageUri }} style={styles.image} />

        <View style={styles.cardBody}>
          <Text style={[styles.address, { color: theme.colors.text }]}>{item.address}</Text>

          {entryNote ? (
            <View style={[styles.notePanel, { backgroundColor: theme.colors.surfaceMuted }]}>
              <Text style={[styles.noteLabel, { color: theme.colors.primary }]}>Journal Entry</Text>
              <Text
                numberOfLines={2}
                ellipsizeMode="tail"
                style={[styles.description, { color: theme.colors.textMuted }]}
              >
                {entryNote}
              </Text>
            </View>
          ) : null}

          <View style={[styles.actionRow, { borderTopColor: theme.colors.border }]}>
            <Text style={[styles.timestamp, { color: theme.colors.textMuted }]}>
              {new Date(item.createdAt).toLocaleString()}
            </Text>

            <Pressable
              onPress={() => confirmRemove(item.id)}
              style={[styles.removeButton, { backgroundColor: theme.colors.danger }]}
            >
              <Text style={styles.removeButtonText}>Remove</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]} edges={['left', 'right']}>
      <FlatList
        contentContainerStyle={[
          styles.listContent,
          {
            paddingTop: insets.top + 8,
            paddingBottom: footerSpace + 22,
          },
        ]}
        data={entries}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={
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
              <Text style={[styles.brandTitle, { color: theme.colors.text }]}>Travel Diary</Text>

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

            <Text style={[styles.screenSubtitle, { color: theme.colors.textMuted }]}>Keep your travel photos, places, and notes together in one clean journal.</Text>
          </View>
        }
        ListEmptyComponent={
          <View
            style={[
              styles.emptyState,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Text style={[styles.emptyStateTitle, { color: theme.colors.text }]}>No Entries yet</Text>
            <Text style={[styles.emptyStateText, { color: theme.colors.textMuted }]}>Your next photo, address, and optional note will appear here.</Text>
          </View>
        }
        showsVerticalScrollIndicator={false}
      />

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
          onPress={() => navigation.navigate('AddTravelEntryScreen')}
          style={[
            styles.addButton,
            {
              backgroundColor: theme.colors.primary,
            },
          ]}
        >
          <Text style={[styles.addButtonText, { color: theme.colors.primaryText }]}>Add Travel Entry</Text>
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
  listContent: {
    paddingHorizontal: 20,
  },
  header: {
    marginBottom: 20,
    gap: 16,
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
  emptyState: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 20,
  },
  emptyStateTitle: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  emptyStateText: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  card: {
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 2,
    marginBottom: 16,
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 5,
  },
  image: {
    width: '100%',
    height: 170,
  },
  cardBody: {
    padding: 16,
    gap: 12,
  },
  address: {
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 23,
    letterSpacing: 0.2,
  },
  notePanel: {
    borderRadius: 14,
    padding: 13,
    gap: 5,
  },
  noteLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  description: {
    fontSize: 13,
    lineHeight: 19,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  timestamp: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  removeButton: {
    minWidth: 92,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
  },
  removeButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  footerBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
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
  addButton: {
    minHeight: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});
