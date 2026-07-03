import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useTheme } from '@/theme/theme';

interface LoadingSpinnerProps {
  size?: 'small' | 'large';
  color?: string;
  fullScreen?: boolean;
}

export default function LoadingSpinner({
  size = 'large',
  color,
  fullScreen = false,
}: LoadingSpinnerProps) {
  const { theme } = useTheme();

  const spinner = (
    <ActivityIndicator
      size={size}
      color={color || theme.colors.primary}
    />
  );

  if (fullScreen) {
    return <View style={styles.fullScreen}>{spinner}</View>;
  }

  return <View style={styles.container}>{spinner}</View>;
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
});