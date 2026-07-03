import React, { useCallback, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  fetchPortfolioDetail,
  clearPortfolioData,
} from '@/store/slices/portfolioSlice';
import { useTheme } from '@/theme/theme';
import { Spacing } from '@/theme/spacing';
import { formatCurrency, formatPercent } from '@/utils/formatters';
import Header from '@/components/common/Header';
import HoldingItem from '@/components/portfolio/HoldingItem';
import FAB from '@/components/common/FAB';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import EmptyState from '@/components/common/EmptyState';
import Toast from 'react-native-toast-message';

type PortfolioStackParamList = {
  PortfolioDetail: { portfolioId: string };
  AddHolding: { portfolioId: string };
  HoldingDetail: { holdingId: string; portfolioId: string };
};

export default function PortfolioDetailScreen() {
  const { theme } = useTheme();
  const dispatch = useAppDispatch();
  const navigation =
    useNavigation<NativeStackNavigationProp<PortfolioStackParamList>>();
  const route = useRoute<RouteProp<PortfolioStackParamList, 'PortfolioDetail'>>();
  const { portfolioId } = route.params;

  const { selectedPortfolio, holdings, transactions, loading } =
    useAppSelector((state) => state.portfolio);
  const [refreshing, setRefreshing] = React.useState(false);

  const loadDetail = useCallback(async () => {
    try {
      await dispatch(fetchPortfolioDetail(portfolioId)).unwrap();
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to load portfolio' });
    }
  }, [dispatch, portfolioId]);

  useEffect(() => {
    loadDetail();
    return () => {
      dispatch(clearPortfolioData());
    };
  }, [loadDetail, dispatch]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadDetail();
    setRefreshing(false);
  }, [loadDetail]);

  const handleHoldingPress = useCallback(
    (holdingId: string) => {
      navigation.navigate('HoldingDetail', { holdingId, portfolioId });
    },
    [navigation, portfolioId],
  );

  const handleAddHolding = useCallback(() => {
    navigation.navigate('AddHolding', { portfolioId });
  }, [navigation, portfolioId]);

  if (loading && !selectedPortfolio) {
    return <LoadingSpinner fullScreen />;
  }

  if (!selectedPortfolio) {
    return <EmptyState icon="❌" title="Portfolio not found" />;
  }

  const isProfit = selectedPortfolio.pnl >= 0;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Header
        title={selectedPortfolio.name}
        onBack={() => navigation.goBack()}
      />

      {/* Portfolio Summary */}
      <View
        style={[
          styles.summaryCard,
          { backgroundColor: theme.colors.surface },
        ]}>
        <View style={styles.summaryRow}>
          <View>
            <Text
              style={[styles.label, { color: theme.colors.textSecondary }]}>
              Current Value
            </Text>
            <Text style={[styles.value, { color: theme.colors.text }]}>
              {formatCurrency(selectedPortfolio.currentValue)}
            </Text>
          </View>
          <View style={styles.pnlColumn}>
            <Text
              style={[
                styles.pnl,
                {
                  color: isProfit ? theme.colors.profit : theme.colors.loss,
                },
              ]}>
              {isProfit ? '+' : ''}
              {formatCurrency(selectedPortfolio.pnl)}
            </Text>
            <View
              style={[
                styles.pnlBadge,
                {
                  backgroundColor: isProfit
                    ? theme.colors.profitBg
                    : theme.colors.lossBg,
                },
              ]}>
              <Text
                style={{
                  color: isProfit ? theme.colors.profit : theme.colors.loss,
                  fontSize: 13,
                  fontWeight: '600',
                }}>
                {formatPercent(selectedPortfolio.pnlPercent)}
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.metaRow}>
          <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
            Invested: {formatCurrency(selectedPortfolio.totalInvested)}
          </Text>
          <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
            {holdings.length} holdings
          </Text>
        </View>
      </View>

      {/* Holdings List */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Holdings
        </Text>
      </View>

      <FlatList
        data={holdings}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <HoldingItem
            holding={item}
            onPress={() => handleHoldingPress(item.id)}
          />
        )}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <EmptyState
            icon="📋"
            title="No Holdings"
            description="Add your first stock to this portfolio"
            actionLabel="Add Holding"
            onAction={handleAddHolding}
          />
        }
        contentContainerStyle={styles.listContent}
      />

      <FAB onPress={handleAddHolding} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  summaryCard: {
    marginHorizontal: Spacing.md,
    marginTop: Spacing.md,
    padding: Spacing.lg,
    borderRadius: 14,
    elevation: 1,
    shadowColor: 'rgba(0,0,0,0.05)',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 4,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  label: {
    fontSize: 12,
    marginBottom: 4,
  },
  value: {
    fontSize: 26,
    fontWeight: '700',
  },
  pnlColumn: {
    alignItems: 'flex-end',
    gap: 6,
  },
  pnl: {
    fontSize: 18,
    fontWeight: '600',
  },
  pnlBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  sectionHeader: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 100,
  },
});