import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  removeHolding,
} from '@/store/slices/portfolioSlice';
import { useTheme } from '@/theme/theme';
import { Spacing } from '@/theme/spacing';
import { formatCurrency, formatPrice, formatDate, formatPercent, formatVolume } from '@/utils/formatters';
import Header from '@/components/common/Header';
import Toast from 'react-native-toast-message';
import { Holding, Transaction } from '@/types';

type PortfolioStackParamList = {
  HoldingDetail: { holdingId: string; portfolioId: string };
  StockDetail: { symbol: string };
  CreateAlert: { symbol?: string };
};

export default function HoldingDetailScreen() {
  const { theme } = useTheme();
  const dispatch = useAppDispatch();
  const navigation =
    useNavigation<NativeStackNavigationProp<PortfolioStackParamList>>();
  const route = useRoute<RouteProp<PortfolioStackParamList, 'HoldingDetail'>>();
  const { holdingId, portfolioId } = route.params;

  const holdings = useAppSelector((state) => state.portfolio.holdings);
  const transactions = useAppSelector((state) => state.portfolio.transactions);

  const holding = useMemo(
    () => holdings.find((h) => h.id === holdingId),
    [holdings, holdingId],
  );

  const holdingTransactions = useMemo(
    () => transactions.filter((t) => t.id === holdingId),
    [transactions, holdingId],
  );

  const isProfit = (holding?.pnl ?? 0) >= 0;

  // Sample chart data (placeholder)
  const chartData = useMemo(() => {
    const data = [];
    const base = holding?.buyPrice || 500;
    for (let i = 0; i < 30; i++) {
      data.push({
        value: base + (Math.random() - 0.4) * 50,
        label: `D${i + 1}`,
      });
    }
    return data;
  }, [holding]);

  const handleDelete = useCallback(() => {
    Alert.alert(
      'Delete Holding',
      `Are you sure you want to remove ${holding?.symbol} from your portfolio?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            dispatch(removeHolding(holdingId));
            Toast.show({ type: 'success', text1: 'Holding removed' });
            navigation.goBack();
          },
        },
      ],
    );
  }, [holding, holdingId, dispatch, navigation]);

  if (!holding) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Header title="Holding" onBack={() => navigation.goBack()} />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ color: theme.colors.textSecondary }}>
            Holding not found
          </Text>
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Header
        title={holding.symbol}
        onBack={() => navigation.goBack()}
      />

      {/* Stock Info */}
      <View style={styles.stockInfo}>
        <View>
          <Text style={[styles.companyName, { color: theme.colors.text }]}>
            {holding.companyName || holding.symbol}
          </Text>
          {holding.sector && (
            <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>
              {holding.sector}
            </Text>
          )}
        </View>
        <View style={styles.priceColumn}>
          <Text style={[styles.currentPrice, { color: theme.colors.text }]}>
            {formatPrice(holding.currentPrice)}
          </Text>
          <Text
            style={{
              color: isProfit ? theme.colors.profit : theme.colors.loss,
              fontSize: 14,
              fontWeight: '500',
            }}>
            {formatPercent(holding.pnlPercent)} ({isProfit ? '+' : ''}
            {formatCurrency(holding.pnl)})
          </Text>
        </View>
      </View>

      {/* Simple Price Chart Placeholder */}
      <View
        style={[
          styles.chartContainer,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
        ]}>
        <Text style={[styles.chartTitle, { color: theme.colors.text }]}>
          Price Trend (30 Days)
        </Text>
        <View style={styles.chartPlaceholder}>
          {chartData.map((point, i) => {
            const height = 40 + Math.random() * 60;
            return (
              <View
                key={i}
                style={[
                  styles.chartBar,
                  {
                    height: height % 100,
                    backgroundColor: point.value >= (holding?.buyPrice || 0)
                      ? theme.colors.profit + '60'
                      : theme.colors.loss + '60',
                  },
                ]}
              />
            );
          })}
        </View>
      </View>

      {/* Holdings Details */}
      <View
        style={[
          styles.detailsCard,
          { backgroundColor: theme.colors.surface },
        ]}>
        <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
          Investment Details
        </Text>
        <View style={styles.detailRow}>
          <Text style={{ color: theme.colors.textSecondary }}>Quantity</Text>
          <Text style={{ color: theme.colors.text, fontWeight: '600' }}>
            {holding.quantity} shares
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={{ color: theme.colors.textSecondary }}>Avg. Buy Price</Text>
          <Text style={{ color: theme.colors.text, fontWeight: '600' }}>
            {formatPrice(holding.buyPrice)}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={{ color: theme.colors.textSecondary }}>Total Invested</Text>
          <Text style={{ color: theme.colors.text, fontWeight: '600' }}>
            {formatCurrency(holding.totalInvested)}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={{ color: theme.colors.textSecondary }}>Current Value</Text>
          <Text style={{ color: theme.colors.text, fontWeight: '600' }}>
            {formatCurrency(holding.currentValue)}
          </Text>
        </View>
        <View style={[styles.detailRow, styles.lastRow]}>
          <Text style={{ color: theme.colors.textSecondary }}>Day Change</Text>
          <Text
            style={{
              color:
                holding.change >= 0
                  ? theme.colors.profit
                  : theme.colors.loss,
              fontWeight: '600',
            }}>
            {holding.change >= 0 ? '+' : ''}
            {holding.change.toFixed(2)} ({formatPercent(holding.changePercent)})
          </Text>
        </View>
      </View>

      {/* Transaction History */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Transaction History
        </Text>
      </View>

      {holdingTransactions.length > 0 ? (
        holdingTransactions.map((txn) => (
          <View
            key={txn.id}
            style={[
              styles.txnItem,
              {
                backgroundColor: theme.colors.surface,
                borderBottomColor: theme.colors.border,
              },
            ]}>
            <View style={styles.txnLeft}>
              <View
                style={[
                  styles.txnBadge,
                  {
                    backgroundColor:
                      txn.type === 'buy'
                        ? theme.colors.infoBg
                        : txn.type === 'sell'
                          ? theme.colors.warningBg
                          : theme.colors.successBg,
                  },
                ]}>
                <Text
                  style={{
                    color:
                      txn.type === 'buy'
                        ? theme.colors.info
                        : txn.type === 'sell'
                          ? theme.colors.warning
                          : theme.colors.success,
                    fontSize: 11,
                    fontWeight: '700',
                    textTransform: 'uppercase',
                  }}>
                  {txn.type}
                </Text>
              </View>
              <View>
                <Text style={{ color: theme.colors.text, fontSize: 14, fontWeight: '500' }}>
                  {txn.quantity} shares @ {formatPrice(txn.price)}
                </Text>
                <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                  {formatDate(txn.date)}
                </Text>
              </View>
            </View>
            <Text style={{ color: theme.colors.text, fontWeight: '600' }}>
              {formatCurrency(txn.totalAmount)}
            </Text>
          </View>
        ))
      ) : (
        <View
          style={[
            styles.txnItem,
            { backgroundColor: theme.colors.surface },
          ]}>
          <Text style={{ color: theme.colors.textSecondary, fontSize: 14 }}>
            No transactions recorded
          </Text>
        </View>
      )}

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={[
            styles.actionBtn,
            {
              backgroundColor: theme.colors.infoBg,
              borderColor: theme.colors.info,
            },
          ]}
          onPress={() =>
            navigation.navigate('StockDetail', { symbol: holding.symbol })
          }>
          <Text style={{ color: theme.colors.info, fontWeight: '600' }}>
            📊 View Stock
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.actionBtn,
            {
              backgroundColor: theme.colors.warningBg,
              borderColor: theme.colors.warning,
            },
          ]}
          onPress={() =>
            navigation.navigate('CreateAlert', { symbol: holding.symbol })
          }>
          <Text style={{ color: theme.colors.warning, fontWeight: '600' }}>
            🔔 Set Alert
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.actionBtn,
            {
              backgroundColor: theme.colors.errorBg,
              borderColor: theme.colors.error,
            },
          ]}
          onPress={handleDelete}>
          <Text style={{ color: theme.colors.error, fontWeight: '600' }}>
            🗑️ Delete
          </Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  stockInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  companyName: {
    fontSize: 20,
    fontWeight: '700',
  },
  priceColumn: {
    alignItems: 'flex-end',
  },
  currentPrice: {
    fontSize: 22,
    fontWeight: '700',
  },
  chartContainer: {
    marginHorizontal: Spacing.md,
    borderRadius: 14,
    padding: Spacing.md,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  chartTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: Spacing.sm,
  },
  chartPlaceholder: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 120,
    gap: 2,
    paddingBottom: 10,
  },
  chartBar: {
    flex: 1,
    borderRadius: 2,
    minWidth: 4,
  },
  detailsCard: {
    marginHorizontal: Spacing.md,
    borderRadius: 14,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    elevation: 1,
    shadowColor: 'rgba(0,0,0,0.04)',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 2,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: Spacing.md,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  lastRow: {
    borderBottomWidth: 0,
  },
  sectionHeader: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  txnItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  txnLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  txnBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  actions: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});