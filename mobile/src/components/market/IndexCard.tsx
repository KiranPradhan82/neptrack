import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/theme/theme';
import { Spacing } from '@/theme/spacing';
import { MarketIndex } from '@/types';
import { formatPercent } from '@/utils/formatters';

interface IndexCardProps {
  index: MarketIndex;
}

export default function IndexCard({ index }: IndexCardProps) {
  const { theme } = useTheme();
  const isPositive = index.change >= 0;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isPositive ? theme.colors.profitBg : theme.colors.lossBg,
          borderColor: isPositive ? theme.colors.profit + '30' : theme.colors.loss + '30',
        },
      ]}>
      <Text
        style={[styles.name, { color: theme.colors.text }]}
        numberOfLines={1}>
        {index.name}
      </Text>
      <Text style={[styles.value, { color: theme.colors.text }]}>
        {index.value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
      </Text>
      <View
        style={[
          styles.changeBadge,
          {
            backgroundColor: isPositive ? theme.colors.profit : theme.colors.loss,
          },
        ]}>
        <Text style={styles.changeText}>
          {formatPercent(index.changePercent)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    padding: Spacing.md,
    borderWidth: 1,
    flex: 1,
    minWidth: 140,
    marginHorizontal: Spacing.xs,
  },
  name: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 4,
  },
  value: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: Spacing.sm,
  },
  changeBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  changeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
});