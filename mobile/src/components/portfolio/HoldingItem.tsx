import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@/theme/theme';
import { Spacing } from '@/theme/spacing';
import { Holding } from '@/types';
import { formatCurrency, formatPercent } from '@/utils/formatters';

interface HoldingItemProps {
  holding: Holding;
  onPress?: () => void;
}

export default function HoldingItem({ holding, onPress }: HoldingItemProps) {
  const { theme } = useTheme();
  const isProfit = holding.pnl >= 0;

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: theme.colors.surface }]}
      onPress={onPress}
      activeOpacity={0.7}>
      <View style={styles.left}>
        <View
          style={[
            styles.symbolBadge,
            { backgroundColor: theme.colors.primary + '15' },
          ]}>
          <Text style={[styles.symbol, { color: theme.colors.primary }]}>
            {holding.symbol.substring(0, 3)}
          </Text>
        </View>
        <View style={styles.info}>
          <Text style={[styles.name, { color: theme.colors.text }]}>
            {holding.companyName || holding.symbol}
          </Text>
          <Text style={[styles.qty, { color: theme.colors.textSecondary }]}>
            {holding.quantity} shares @ Rs. {holding.buyPrice.toFixed(2)}
          </Text>
        </View>
      </View>

      <View style={styles.right}>
        <Text style={[styles.currentPrice, { color: theme.colors.text }]}>
          {formatCurrency(holding.currentValue)}
        </Text>
        <View style={styles.pnlRow}>
          <Text
            style={[
              styles.pnl,
              {
                color: isProfit ? theme.colors.profit : theme.colors.loss,
              },
            ]}>
            {isProfit ? '+' : ''}
            {formatCurrency(holding.pnl)}
          </Text>
          <Text
            style={[
              styles.pnlPercent,
              {
                color: isProfit ? theme.colors.profit : theme.colors.loss,
                backgroundColor: isProfit
                  ? theme.colors.profitBg
                  : theme.colors.lossBg,
              },
            ]}>
            {formatPercent(holding.pnlPercent)}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: 12,
    marginVertical: Spacing.xs,
    elevation: 1,
    shadowColor: 'rgba(0,0,0,0.04)',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 2,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: Spacing.md,
  },
  symbolBadge: {
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  symbol: {
    fontSize: 14,
    fontWeight: '700',
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 14,
    fontWeight: '600',
  },
  qty: {
    fontSize: 12,
    marginTop: 2,
  },
  right: {
    alignItems: 'flex-end',
  },
  currentPrice: {
    fontSize: 15,
    fontWeight: '600',
  },
  pnlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 6,
  },
  pnl: {
    fontSize: 13,
    fontWeight: '500',
  },
  pnlPercent: {
    fontSize: 11,
    fontWeight: '600',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
});