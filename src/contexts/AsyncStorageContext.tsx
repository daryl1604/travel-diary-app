import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';

import { STORAGE_KEYS } from '../constants/storage';
import { configureNotifications, sendEntrySavedNotification } from '../services/notifications';
import { TravelEntry } from '../types/travelEntry';

interface SaveTravelEntryResult {
  notificationScheduled: boolean;
  message: string;
}

interface AsyncStorageContextValue {
  entries: TravelEntry[];
  isLoading: boolean;
  addTravelEntry: (entry: TravelEntry) => Promise<SaveTravelEntryResult>;
  removeTravelEntry: (entryId: string) => Promise<void>;
}

const AsyncStorageContext = createContext<AsyncStorageContextValue | undefined>(undefined);

export function AsyncStorageProvider({ children }: { children: React.ReactNode }) {
  const [entries, setEntries] = useState<TravelEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function bootstrap() {
      try {
        const value = await AsyncStorage.getItem(STORAGE_KEYS.entries);
        setEntries(value ? (JSON.parse(value) as TravelEntry[]) : []);
      } catch (error) {
        console.error('Failed to load travel entries.', error);
        setEntries([]);
      }

      await configureNotifications();
      setIsLoading(false);
    }

    void bootstrap();
  }, []);

  async function persistEntries(nextEntries: TravelEntry[]) {
    setEntries(nextEntries);

    try {
      await AsyncStorage.setItem(STORAGE_KEYS.entries, JSON.stringify(nextEntries));
    } catch (error) {
      console.error('Failed to save travel entries.', error);
      throw new Error('Failed to save data locally.');
    }
  }

  async function addTravelEntry(entry: TravelEntry): Promise<SaveTravelEntryResult> {
    const nextEntries = [entry, ...entries];
    await persistEntries(nextEntries);
    const notificationResult = await sendEntrySavedNotification(entry.address, entry.description);

    return {
      notificationScheduled: notificationResult.scheduled,
      message: 'Your travel memory is now on the home screen.',
    };
  }

  async function removeTravelEntry(entryId: string) {
    const nextEntries = entries.filter((entry) => entry.id !== entryId);
    await persistEntries(nextEntries);
  }

  return (
    <AsyncStorageContext.Provider value={{ entries, isLoading, addTravelEntry, removeTravelEntry }}>
      {children}
    </AsyncStorageContext.Provider>
  );
}

export function useAsyncStorage() {
  const context = useContext(AsyncStorageContext);

  if (!context) {
    throw new Error('useAsyncStorage must be used inside AsyncStorageProvider.');
  }

  return context;
}
