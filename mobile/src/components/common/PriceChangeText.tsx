import React from 'react';
import { Text, StyleSheet } from 'react-native';
import { useTheme } from '@/theme/theme';
import { formatPercent } from '@/utils/formatters';

interface PriceChangeTextProps {
  change: number;
  changePercent: number;
  size?: 'sm' | 'md' | 'lg';
}

export default function PriceChangeText({
  change,
  changePercent,
  size = 'sm',
}: PriceChangeTextProps) {
  const { theme } = useTheme();
  const isPositive = change >= 0;

  const color = isPositive ? theme.colors.profit : theme.colors.loss;
  const fontSize = size === 'sm' ? 12 : size === 'md' ? 14 : 16;
  const fontWeight = size === 'lg' ? '700' : '500';

  return (
    <Text style={[styles.text, { color, fontSize, fontWeight }]}>
      {formatPercent(changePercent)}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: {
    textAlign: 'right',
  },
});