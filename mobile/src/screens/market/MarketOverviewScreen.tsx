import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  setIndices,
  setGainers,
  setLosers,
  setMarketOpen,
} from '@/store/slices/marketSlice';
import { useTheme } from '@/theme/theme';
import { Spacing } from '@/theme/spacing';
import { formatPercent } from '@/utils/formatters';
import { isMarketOpen, getColorForChange } from '@/utils/helpers';
import { market_service } from '@/services/market.service';
import SearchInput from '@/components/common/SearchInput';
import IndexCard from '@/components/market/IndexCard';
import GainerLoserItem from '@/components/market/GainerLoserItem';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import Toast from 'react-native-toast-message';

type RootStackParamList = {
  StockSearch: undefined;
  StockDetail: { symbol: string };
};

export default function MarketOverviewScreen() {
  const dispatch = useAppDispatch();
  const { indices, gainers, losers, loading, isMarketOpen: marketOpen } =
    useAppSelector((state) => state.market);
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { theme } = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const [showGainers, setShowGainers] = useState(true);

  const loadMarketData = useCallback(async () => {
    try {
      const [indicesData, gainersData, losersData, statusData] =
        await Promise.all([
          market_service.getIndices().catch(() => []),
          market_service.getGainers().catch(() => []),
          market_service.getLosers().catch(() => []),
          market_service.getMarketStatus().catch(() => ({ isOpen: isMarketOpen() })),
        ]);

      dispatch(setIndices(indicesData));
      dispatch(setGainers(gainersData));
      dispatch(setLosers(losersData));
      dispatch(setMarketOpen(statusData.isOpen));
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to load market data' });
    }
  }, [dispatch]);

  useEffect(() => {
    loadMarketData();
  }, [loadMarketData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadMarketData();
    setRefreshing(false);
  }, [loadMarketData]);

  const nepseIndex = useMemo(
    () => indices.find((i) => i.name.includes('NEPSE')) || indices[0],
    [indices],
  );

  const handleStockPress = useCallback(
    (symbol: string) => {
      navigation.navigate('StockDetail', { symbol });
    },
    [navigation],
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.scrollContent}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }>
      {/* Search Bar */}
      <SearchInput
        value=""
        onChange={(text) => {
          if (text.length >= 2) {
            navigation.navigate('StockSearch' as never);
          }
        }}
        placeholder="Search stocks..."
      />

      {/* Market Status */}
      <View style={styles.statusRow}>
        <View
          style={[
            styles.statusDot,
            {
              backgroundColor: marketOpen
                ? theme.colors.profit
                : theme.colors.error,
            },
          ]}
        />
        <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>
          Market is {marketOpen ? 'Open' : 'Closed'}
        </Text>
      </View>

      {/* NEPSE Index Card */}
      {nepseIndex && (
        <View
          style={[
            styles.indexMainCard,
            {
              backgroundColor: nepseIndex.change >= 0
                ? theme.colors.profitBg
                : theme.colors.lossBg,
              borderColor: nepseIndex.change >= 0
                ? theme.colors.profit + '30'
                : theme.colors.loss + '30',
            },
          ]}>
          <Text
            style={[
              styles.indexMainName,
              { color: theme.colors.text },
            ]}>
            {nepseIndex.name}
          </Text>
          <Text
            style={[
              styles.indexMainValue,
              { color: theme.colors.text },
            ]}>
            {nepseIndex.value.toLocaleString('en-IN', {
              minimumFractionDigits: 2,
            })}
          </Text>
          <View style={styles.indexMainChange}>
            <Text
              style={{
                color: getColorForChange(nepseIndex.change),
                fontSize: 18,
                fontWeight: '700',
              }}>
              {nepseIndex.change >= 0 ? '+' : ''}
              {nepseIndex.change.toFixed(2)}
            </Text>
            <View
              style={[
                styles.indexChangeBadge,
                {
                  backgroundColor: getColorForChange(nepseIndex.change),
                },
              ]}>
              <Text style={styles.badgeText}>
                {formatPercent(nepseIndex.changePercent)}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Other Indices */}
      {indices.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.indicesScroll}>
          {indices
            .filter((i) => i !== nepseIndex)
            .map((index) => (
              <IndexCard key={index.name} index={index} />
            ))}
        </ScrollView>
      )}

      {/* Gainers / Losers Toggle */}
      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[
            styles.toggleBtn,
            {
              backgroundColor: showGainers
                ? theme.colors.profit
                : 'transparent',
            },
          ]}
          onPress={() => setShowGainers(true)}>
          <Text
            style={{
              color: showGainers ? '#FFFFFF' : theme.colors.profit,
              fontWeight: '600',
              fontSize: 14,
            }}>
            📈 Top Gainers
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.toggleBtn,
            {
              backgroundColor: !showGainers
                ? theme.colors.loss
                : 'transparent',
            },
          ]}
          onPress={() => setShowGainers(false)}>
          <Text
            style={{
              color: !showGainers ? '#FFFFFF' : theme.colors.loss,
              fontWeight: '600',
              fontSize: 14,
            }}>
            📉 Top Losers
          </Text>
        </TouchableOpacity>
      </View>

      {/* Gainers/Losers List */}
      <View
        style={[
          styles.listCard,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
          },
        ]}>
        {(showGainers ? gainers : losers).length > 0 ? (
          (showGainers ? gainers : losers)
            .slice(0, 5)
            .map((stock, idx) => (
              <TouchableOpacity
                key={stock.symbol}
                onPress={() => handleStockPress(stock.symbol)}
                activeOpacity={0.7}>
                <GainerLoserItem
                  stock={stock}
                  rank={idx + 1}
                  type={showGainers ? 'gainer' : 'loser'}
                />
              </TouchableOpacity>
            ))
        ) : (
          <View style={styles.emptyList}>
            <Text style={{ color: theme.colors.textSecondary }}>
              {showGainers ? 'No gainers today' : 'No losers today'}
            </Text>
          </View>
        )}
      </View>

      <View style={{ height: 80 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    marginTop: Spacing.md,
    marginBottom: Spacing.md,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  indexMainCard: {
    marginHorizontal: Spacing.md,
    borderRadius: 16,
    padding: Spacing.lg,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  indexMainName: {
    fontSize: 14,
    fontWeight: '500',
    opacity: 0.8,
  },
  indexMainValue: {
    fontSize: 36,
    fontWeight: '700',
    marginTop: 4,
  },
  indexMainChange: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  indexChangeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  indicesScroll: {
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.lg,
  },
  toggleRow: {
    flexDirection: 'row',
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.md,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
  },
  listCard: {
    marginHorizontal: Spacing.md,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  emptyList: {
    padding: Spacing.xl,
    alignItems: 'center',
  },
});