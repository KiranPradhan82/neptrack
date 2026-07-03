import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '@/theme/theme';
import { Spacing } from '@/theme/spacing';
import { StockPrice } from '@/types';
import PriceChangeText from './PriceChangeText';

interface StockCardProps {
  stock: StockPrice;
  onPress?: () => void;
}

export default function StockCard({ stock, onPress }: StockCardProps) {
  const { theme } = useTheme();

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: theme.colors.surface }]}
      onPress={onPress}
      activeOpacity={0.7}>
      <View style={styles.left}>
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
        <PriceChangeText change={stock.change} changePercent={stock.changePercent} />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
    elevation: 1,
    shadowColor: 'rgba(0,0,0,0.05)',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 2,
    marginVertical: Spacing.xs,
  },
  left: {
    flex: 1,
    marginRight: Spacing.md,
  },
  right: {
    alignItems: 'flex-end',
  },
  symbol: {
    fontSize: 16,
    fontWeight: '600',
  },
  name: {
    fontSize: 12,
    marginTop: 2,
  },
  price: {
    fontSize: 15,
    fontWeight: '600',
  },
});