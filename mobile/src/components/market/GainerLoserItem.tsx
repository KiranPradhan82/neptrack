import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/theme/theme';
import { Spacing } from '@/theme/spacing';
import { StockPrice } from '@/types';
import PriceChangeText from '@/components/common/PriceChangeText';

interface GainerLoserItemProps {
  stock: StockPrice;
  rank: number;
  type: 'gainer' | 'loser';
  onPress?: () => void;
}

export default function GainerLoserItem({
  stock,
  rank,
  type,
  onPress,
}: GainerLoserItemProps) {
  const { theme } = useTheme();

  return (
    <View
      style={[styles.container, { borderBottomColor: theme.colors.border }]}>
      <Text
        style={[
          styles.rank,
          {
            color:
              type === 'gainer'
                ? theme.colors.profit
                : theme.colors.loss,
          },
        ]}>
        {rank}
      </Text>
      <View style={styles.info}>
        <Text style={[styles.symbol, { color: theme.colors.text }]}>
          {stock.symbol}
        </Text>
        {stock.companyName ? (
          <Text
            style={[styles.name, { color: theme.colors.textSecondary }]}
            numberOfLines={1}>
            {stock.companyName}
          </Text>
        ) : null}
      </View>
      <View style={styles.right}>
        <Text style={[styles.price, { color: theme.colors.text }]}>
          Rs. {stock.close.toFixed(2)}
        </Text>
        <PriceChangeText
          change={stock.change}
          changePercent={stock.changePercent}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
  },
  rank: {
    fontSize: 16,
    fontWeight: '700',
    width: 28,
    textAlign: 'center',
  },
  info: {
    flex: 1,
    marginLeft: Spacing.sm,
    marginRight: Spacing.md,
  },
  symbol: {
    fontSize: 14,
    fontWeight: '600',
  },
  name: {
    fontSize: 12,
    marginTop: 1,
  },
  right: {
    alignItems: 'flex-end',
  },
  price: {
    fontSize: 14,
    fontWeight: '600',
  },
});