import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { STORAGE_KEYS } from '../constants/storage';
import { darkTheme, lightTheme } from '../constants/theme';
import { AppTheme, ThemeMode } from '../types/theme';

interface ThemeContextValue {
  isLoading: boolean;
  theme: AppTheme;
  toggleTheme: () => Promise<void>;
}

interface DialogAction {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
}

interface ThemedDialogProps {
  visible: boolean;
  title: string;
  message: string;
  theme: AppTheme;
  actions: DialogAction[];
  onRequestClose: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>('light');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadTheme() {
      try {
        const value = await AsyncStorage.getItem(STORAGE_KEYS.themeMode);
        setMode(value ? (JSON.parse(value) as ThemeMode) : 'light');
      } catch (error) {
        console.error('Failed to load theme mode.', error);
        setMode('light');
      } finally {
        setIsLoading(false);
      }
    }

    void loadTheme();
  }, []);

  async function toggleTheme() {
    const nextMode: ThemeMode = mode === 'light' ? 'dark' : 'light';
    setMode(nextMode);

    try {
      await AsyncStorage.setItem(STORAGE_KEYS.themeMode, JSON.stringify(nextMode));
    } catch (error) {
      console.error('Failed to save theme mode.', error);
    }
  }

  const theme: AppTheme = mode === 'light' ? lightTheme : darkTheme;

  return (
    <ThemeContext.Provider value={{ isLoading, theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error('useTheme must be used inside ThemeProvider.');
  }

  return context;
}

export function ThemedDialog({
  visible,
  title,
  message,
  theme,
  actions,
  onRequestClose,
}: ThemedDialogProps) {
  return (
    <Modal animationType="fade" transparent visible={visible} onRequestClose={onRequestClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onRequestClose} />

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
          <Text style={[styles.title, { color: theme.colors.text }]}>{title}</Text>
          <Text style={[styles.message, { color: theme.colors.textMuted }]}>{message}</Text>

          <View style={styles.actions}>
            {actions.map((action) => {
              const isPrimary = action.variant === 'primary';
              const isDanger = action.variant === 'danger';
              const backgroundColor = isPrimary
                ? theme.colors.primary
                : isDanger
                  ? theme.colors.danger
                  : theme.colors.surface;
              const borderColor = isPrimary || isDanger ? backgroundColor : theme.colors.border;
              const textColor = isPrimary
                ? theme.colors.primaryText
                : isDanger
                  ? '#ffffff'
                  : theme.colors.text;

              return (
                <Pressable
                  key={action.label}
                  onPress={action.onPress}
                  style={[
                    styles.button,
                    {
                      backgroundColor,
                      borderColor,
                    },
                  ]}
                >
                  <Text style={[styles.buttonText, { color: textColor }]}>{action.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.42)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    gap: 12,
    shadowOffset: {
      width: 0,
      height: 14,
    },
    shadowOpacity: 0.24,
    shadowRadius: 24,
    elevation: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 24,
  },
  message: {
    fontSize: 15,
    lineHeight: 22,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  button: {
    flex: 1,
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '800',
  },
});
