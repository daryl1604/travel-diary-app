import { AppTheme } from '../types/theme';

export const lightTheme: AppTheme = {
  mode: 'light',
  colors: {
    background: '#EEF6F0',
    surface: '#F7FBF8',
    surfaceMuted: '#E2F0E7',
    card: '#FFFFFF',
    text: '#123024',
    textMuted: '#5B6F63',
    primary: '#24925E',
    primaryText: '#F7FFF9',
    border: '#C8DED0',
    danger: '#D1663B',
    shadow: 'rgba(18, 48, 36, 0.12)',
  },
};

export const darkTheme: AppTheme = {
  mode: 'dark',
  colors: {
    background: '#08130D',
    surface: '#0F1E15',
    surfaceMuted: '#173025',
    card: '#122419',
    text: '#F3F7F4',
    textMuted: '#A6B7AD',
    primary: '#58C58A',
    primaryText: '#082013',
    border: '#274235',
    danger: '#FF956E',
    shadow: 'rgba(0, 0, 0, 0.3)',
  },
};
