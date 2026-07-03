import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAppSelector } from '@/store/hooks';
import { useTheme } from '@/theme/theme';
import { Spacing } from '@/theme/spacing';
import {
  formatPrice,
  formatCurrency,
  formatPercent,
  formatVolume,
} from '@/utils/formatters';
import { getColorForChange } from '@/utils/helpers';
import Header from '@/components/common/Header';
import { market_service } from '@/services/market.service';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import Toast from 'react-native-toast-message';
import { StockPrice } from '@/types';

type MarketStackParamList = {
  StockDetail: { symbol: string };
  AddHolding: { portfolioId: string };
  CreateAlert: { symbol?: string };
};

const TIMEFRAMES = ['1D', '1W', '1M', '3M', '1Y'] as const;

export default function StockDetailScreen() {
  const { theme } = useTheme();
  const navigation =
    useNavigation<NativeStackNavigationProp<MarketStackParamList>>();
  const route = useRoute<RouteProp<MarketStackParamList, 'StockDetail'>>();
  const { symbol } = route.params;

  const prices = useAppSelector((state) => state.market.prices);
  const [loading, setLoading] = useState(true);
  const [selectedTimeframe, setSelectedTimeframe] = useState<'1D' | '1W' | '1M' | '3M' | '1Y'>('1M');
  const [historicalData, setHistoricalData] = useState<
    { date: string; close: number; volume: number }[]
  >([]);
  const [stock, setStock] = useState<StockPrice | null>(null);

  const loadStock = useCallback(async () => {
    setLoading(true);
    try {
      const [detail, history] = await Promise.all([
        market_service.getStockDetail(symbol).catch(() => null),
        market_service.getHistoricalPrices(symbol, selectedTimeframe).catch(
          () => [],
        ),
      ]);

      if (detail) setStock(detail);
      else if (prices[symbol]) setStock(prices[symbol]);

      setHistoricalData(history);
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to load stock data' });
    } finally {
      setLoading(false);
    }
  }, [symbol, selectedTimeframe, prices]);

  useEffect(() => {
    loadStock();
  }, [loadStock]);

  const currentData = stock || prices[symbol];
  const isPositive = (currentData?.change ?? 0) >= 0;

  // Chart bars
  const chartBars = useMemo(() => {
    if (historicalData.length === 0) {
      return Array.from({ length: 20 }, () => 30 + Math.random() * 70);
    }
    const closes = historicalData.map((d) => d.close);
    const min = Math.min(...closes);
    const max = Math.max(...closes);
    const range = max - min || 1;
    return closes.map((c) => 20 + ((c - min) / range) * 80);
  }, [historicalData]);

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  if (!currentData) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Header title={symbol} onBack={() => navigation.goBack()} />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ color: theme.colors.textSecondary }}>
            Stock data not available
          </Text>
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Header title={symbol} onBack={() => navigation.goBack()} />

      {/* Price Header */}
      <View style={styles.priceHeader}>
        <Text style={[styles.companyName, { color: theme.colors.text }]}>
          {currentData.companyName || symbol}
        </Text>
        <Text style={[styles.currentPrice, { color: theme.colors.text }]}>
          Rs. {currentData.close.toFixed(2)}
        </Text>
        <View style={styles.changeRow}>
          <Text
            style={{
              color: getColorForChange(currentData.change),
              fontSize: 16,
              fontWeight: '600',
            }}>
            {currentData.change >= 0 ? '+' : ''}
            {currentData.change.toFixed(2)}
          </Text>
          <View
            style={[
              styles.changeBadge,
              {
                backgroundColor: getColorForChange(currentData.change),
              },
            ]}>
            <Text style={styles.badgeText}>
              {formatPercent(currentData.changePercent)}
            </Text>
          </View>
        </View>
      </View>

      {/* Timeframe Selector */}
      <View style={styles.timeframeRow}>
        {TIMEFRAMES.map((tf) => (
          <TouchableOpacity
            key={tf}
            style={[
              styles.tfBtn,
              {
                backgroundColor:
                  selectedTimeframe === tf
                    ? theme.colors.primary
                    : theme.colors.surface,
                borderColor:
                  selectedTimeframe === tf
                    ? theme.colors.primary
                    : theme.colors.border,
              },
            ]}
            onPress={() => setSelectedTimeframe(tf)}>
            <Text
              style={{
                color:
                  selectedTimeframe === tf
                    ? '#FFFFFF'
                    : theme.colors.textSecondary,
                fontSize: 13,
                fontWeight: '600',
              }}>
              {tf}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Chart */}
      <View
        style={[
          styles.chartContainer,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
        ]}>
        <View style={styles.chartArea}>
          {chartBars.map((height, i) => (
            <View
              key={i}
              style={[
                styles.chartBar,
                {
                  height: `${height}%`,
                  backgroundColor: isPositive
                    ? theme.colors.profit + '70'
                    : theme.colors.loss + '70',
                },
              ]}
            />
          ))}
        </View>
      </View>

      {/* Key Stats */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Key Statistics
        </Text>
      </View>
      <View
        style={[
          styles.statsCard,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
        ]}>
        <View style={styles.statRow}>
          <Text style={{ color: theme.colors.textSecondary }}>Open</Text>
          <Text style={{ color: theme.colors.text, fontWeight: '500' }}>
            {formatPrice(currentData.open)}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={{ color: theme.colors.textSecondary }}>High</Text>
          <Text style={{ color: theme.colors.profit, fontWeight: '500' }}>
            {formatPrice(currentData.high)}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={{ color: theme.colors.textSecondary }}>Low</Text>
          <Text style={{ color: theme.colors.loss, fontWeight: '500' }}>
            {formatPrice(currentData.low)}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={{ color: theme.colors.textSecondary }}>Volume</Text>
          <Text style={{ color: theme.colors.text, fontWeight: '500' }}>
            {formatVolume(currentData.volume)}
          </Text>
        </View>
        <View style={[styles.statRow, { borderBottomWidth: 0 }]}>
          <Text style={{ color: theme.colors.textSecondary }}>Previous Close</Text>
          <Text style={{ color: theme.colors.text, fontWeight: '500' }}>
            {formatPrice(currentData.close - currentData.change)}
          </Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={[
            styles.actionBtn,
            { backgroundColor: theme.colors.primary },
          ]}
          // @ts-ignore
          onPress={() =>
            navigation.navigate('Portfolio', {
              screen: 'AddHolding',
              params: { portfolioId: '' },
            })
          }>
          <Text style={styles.actionBtnText}>➕ Add to Portfolio</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.actionBtn,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
          onPress={() =>
            navigation.navigate('CreateAlert', { symbol })
          }>
          <Text style={[styles.actionBtnText, { color: theme.colors.text }]}>
            🔔 Set Alert
          </Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 60 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  priceHeader: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  companyName: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  currentPrice: {
    fontSize: 36,
    fontWeight: '700',
  },
  changeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: 4,
  },
  changeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  timeframeRow: {
    flexDirection: 'row',
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.md,
    gap: 6,
  },
  tfBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  chartContainer: {
    marginHorizontal: Spacing.md,
    borderRadius: 14,
    padding: Spacing.md,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  chartArea: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 160,
    gap: 2,
    paddingVertical: 10,
  },
  chartBar: {
    flex: 1,
    borderRadius: 2,
    minWidth: 3,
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
  statsCard: {
    marginHorizontal: Spacing.md,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: Spacing.lg,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  actions: {
    marginHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  actionBtn: {
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: 'transparent',
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});