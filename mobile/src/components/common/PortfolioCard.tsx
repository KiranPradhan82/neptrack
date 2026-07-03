import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/theme/theme';
import { Spacing } from '@/theme/spacing';
import { Portfolio } from '@/types';
import { formatCurrency, formatPercent } from '@/utils/formatters';

interface PortfolioCardProps {
  portfolio: Portfolio;
  onPress?: () => void;
}

export default function PortfolioCard({ portfolio, onPress }: PortfolioCardProps) {
  const { theme } = useTheme();
  const isProfit = portfolio.pnl >= 0;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
        },
      ]}>
      <View style={styles.header}>
        <View
          style={[
            styles.colorDot,
            { backgroundColor: portfolio.color || theme.colors.primary },
          ]}
        />
        <View style={styles.headerText}>
          <Text style={[styles.name, { color: theme.colors.text }]}>
            {portfolio.name}
          </Text>
          <Text style={[styles.count, { color: theme.colors.textSecondary }]}>
            {portfolio.holdingsCount} holdings
          </Text>
        </View>
        {portfolio.isDefault && (
          <View
            style={[
              styles.badge,
              { backgroundColor: theme.colors.primaryBg || theme.colors.primaryLight + '22' },
            ]}>
            <Text style={{ color: theme.colors.primary, fontSize: 10, fontWeight: '600' }}>
              Default
            </Text>
          </View>
        )}
      </View>

      <View style={styles.divider} />

      <View style={styles.body}>
        <View>
          <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
            Current Value
          </Text>
          <Text style={[styles.value, { color: theme.colors.text }]}>
            {formatCurrency(portfolio.currentValue)}
          </Text>
        </View>
        <View style={styles.pnlContainer}>
          <Text
            style={[
              styles.pnlAmount,
              { color: isProfit ? theme.colors.profit : theme.colors.loss },
            ]}>
            {isProfit ? '+' : ''}
            {formatCurrency(portfolio.pnl)}
          </Text>
          <Text
            style={[
              styles.pnlPercent,
              {
                color: isProfit ? theme.colors.profit : theme.colors.loss,
              },
            ]}>
            {formatPercent(portfolio.pnlPercent)}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: Spacing.md,
    marginVertical: Spacing.xs,
    elevation: 1,
    shadowColor: 'rgba(0,0,0,0.04)',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: Spacing.sm,
  },
  headerText: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
  },
  count: {
    fontSize: 12,
    marginTop: 1,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: Spacing.md,
  },
  body: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  label: {
    fontSize: 12,
    marginBottom: 2,
  },
  value: {
    fontSize: 18,
    fontWeight: '700',
  },
  pnlContainer: {
    alignItems: 'flex-end',
  },
  pnlAmount: {
    fontSize: 15,
    fontWeight: '600',
  },
  pnlPercent: {
    fontSize: 13,
    marginTop: 2,
  },
});