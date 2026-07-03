import React from 'react';
import {
  TouchableOpacity,
  View,
  Text,
  StyleSheet,
  Platform,
} from 'react-native';
import { useTheme } from '@/theme/theme';

interface FABProps {
  onPress: () => void;
  label?: string;
  icon?: string;
}

export default function FAB({ onPress, label, icon = '+' }: FABProps) {
  const { theme } = useTheme();

  return (
    <TouchableOpacity
      style={[
        styles.fab,
        {
          backgroundColor: theme.colors.primary,
          shadowColor: theme.colors.primary + '40',
          bottom: Platform.OS === 'ios' ? 90 : 70,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.8}>
      <Text style={styles.icon}>{icon}</Text>
      {label ? (
        <Text style={styles.label}>{label}</Text>
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 8,
    flexDirection: 'row',
    zIndex: 10,
  },
  icon: {
    fontSize: 24,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  label: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
});