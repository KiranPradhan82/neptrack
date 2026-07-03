import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { Colors } from './colors';
import { Spacing } from './spacing';
import { Typography } from './typography';

type ThemeMode = 'light' | 'dark';

interface ThemeColors {
  primary: string;
  primaryLight: string;
  primaryDark: string;
  secondary: string;
  secondaryLight: string;
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  border: string;
  success: string;
  successBg: string;
  error: string;
  errorBg: string;
  warning: string;
  warningBg: string;
  info: string;
  infoBg: string;
  profit: string;
  profitBg: string;
  loss: string;
  lossBg: string;
  shadow: string;
  overlay: string;
}

interface Theme {
  mode: ThemeMode;
  colors: ThemeColors;
  spacing: typeof Spacing;
  typography: typeof Typography;
  isDark: boolean;
}

interface LightColors extends ThemeColors {}
interface DarkColors extends ThemeColors {}

const lightColors: LightColors = {
  primary: Colors.primary,
  primaryLight: Colors.primaryLight,
  primaryDark: Colors.primaryDark,
  secondary: Colors.secondary,
  secondaryLight: Colors.secondaryLight,
  background: Colors.background,
  surface: Colors.surface,
  text: Colors.text,
  textSecondary: Colors.textSecondary,
  border: Colors.border,
  success: Colors.success,
  successBg: Colors.successBg,
  error: Colors.error,
  errorBg: Colors.errorBg,
  warning: Colors.warning,
  warningBg: Colors.warningBg,
  info: Colors.info,
  infoBg: Colors.infoBg,
  profit: Colors.profit,
  profitBg: Colors.profitBg,
  loss: Colors.loss,
  lossBg: Colors.lossBg,
  shadow: Colors.shadow,
  overlay: Colors.overlay,
};

const darkColors: DarkColors = {
  primary: Colors.primaryLight,
  primaryLight: Colors.primaryLight,
  primaryDark: Colors.primary,
  secondary: Colors.secondaryLight,
  secondaryLight: Colors.secondaryLight,
  background: Colors.backgroundDark,
  surface: Colors.surfaceDark,
  text: Colors.textLight,
  textSecondary: Colors.textLightSecondary,
  border: Colors.borderDark,
  success: Colors.success,
  successBg: 'rgba(16, 185, 129, 0.15)',
  error: Colors.error,
  errorBg: 'rgba(239, 68, 68, 0.15)',
  warning: Colors.warning,
  warningBg: 'rgba(245, 158, 11, 0.15)',
  info: Colors.info,
  infoBg: 'rgba(59, 130, 246, 0.15)',
  profit: Colors.profit,
  profitBg: 'rgba(16, 185, 129, 0.2)',
  loss: Colors.loss,
  lossBg: 'rgba(239, 68, 68, 0.2)',
  shadow: 'rgba(0, 0, 0, 0.3)',
  overlay: 'rgba(0, 0, 0, 0.7)',
};

const lightTheme: Theme = {
  mode: 'light',
  colors: lightColors,
  spacing: Spacing,
  typography: Typography,
  isDark: false,
};

const darkTheme: Theme = {
  mode: 'dark',
  colors: darkColors,
  spacing: Spacing,
  typography: Typography,
  isDark: true,
};

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  setThemeMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
  initialMode?: ThemeMode;
}

export function ThemeProvider({ children, initialMode = 'light' }: ThemeProviderProps) {
  const [mode, setMode] = useState<ThemeMode>(initialMode);

  const toggleTheme = useCallback(() => {
    setMode((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const setThemeMode = useCallback((newMode: ThemeMode) => {
    setMode(newMode);
  }, []);

  const theme = mode === 'light' ? lightTheme : darkTheme;

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setThemeMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextType {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

export { lightTheme, darkTheme };
export type { Theme, ThemeMode, ThemeColors };