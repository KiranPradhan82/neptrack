import React, { useCallback, useMemo } from 'react';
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
import { useAppSelector } from '@/store/hooks';
import { useTheme } from '@/theme/theme';
import { Spacing } from '@/theme/spacing';
import { formatCurrency, formatPercent } from '@/utils/formatters';
import { getColorForChange } from '@/utils/helpers';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import EmptyState from '@/components/common/EmptyState';
import HoldingItem from '@/components/portfolio/HoldingItem';

type RootStackParamList = {
  PortfolioDetail: { portfolioId: string };
  AddHolding: { portfolioId: string };
  MarketOverview: undefined;
  CreateAlert: undefined;
};

export default function DashboardScreen() {
  const { theme } = useTheme();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const { user, isAuthenticated } = useAppSelector((state) => state.auth);
  const { portfolios, holdings, loading } = useAppSelector(
    (state) => state.portfolio,
  );
  const { alerts } = useAppSelector((state) => state.alerts);
  const { indices } = useAppSelector((state) => state.market);
  const [refreshing, setRefreshing] = React.useState(false);

  const summary = useMemo(() => {
    const totalValue = portfolios.reduce((sum, p) => sum + p.currentValue, 0);
    const totalInvested = portfolios.reduce(
      (sum, p) => sum + p.totalInvested,
      0,
    );
    const totalPnl = totalValue - totalInvested;
    const totalPnlPercent =
      totalInvested > 0 ? (totalPnl / totalInvested) * 100 : 0;

    // Day P&L from holdings changes
    const dayPnl = holdings.reduce(
      (sum, h) => sum + (h.changePercent / 100) * h.currentValue,
      0,
    );

    return { totalValue, totalPnl, totalPnlPercent, dayPnl, totalInvested };
  }, [portfolios, holdings]);

  const topPerformers = useMemo(() => {
    return [...holdings]
      .sort((a, b) => b.pnlPercent - a.pnlPercent)
      .slice(0, 5);
  }, [holdings]);

  const activeAlerts = useMemo(() => {
    return alerts.filter((a) => a.isActive && !a.isTriggered).slice(0, 3);
  }, [alerts]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    // Fetch data would go here
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  if (!isAuthenticated) {
    return <EmptyState icon="🔒" title="Not authenticated" />;
  }

  const nepseIndex = indices.find((i) => i.name.includes('NEPSE'));

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.scrollContent}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }>
      {/* Greeting */}
      <View style={styles.greeting}>
        <View>
          <Text style={[styles.greetingText, { color: theme.colors.textSecondary }]}>
            Good morning 👋
          </Text>
          <Text style={[styles.userName, { color: theme.colors.text }]}>
            {user?.name || 'Investor'}
          </Text>
        </View>
        {nepseIndex && (
          <View
            style={[
              styles.indexBadge,
              {
                backgroundColor:
                  nepseIndex.change >= 0
                    ? theme.colors.profitBg
                    : theme.colors.lossBg,
              },
            ]}>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 10 }}>
              NEPSE
            </Text>
            <Text
              style={{
                color: getColorForChange(nepseIndex.change),
                fontSize: 13,
                fontWeight: '600',
              }}>
              {formatPercent(nepseIndex.changePercent)}
            </Text>
          </View>
        )}
      </View>

      {/* Portfolio Summary Card */}
      <View
        style={[
          styles.summaryCard,
          { backgroundColor: theme.colors.primary },
        ]}>
        <Text style={styles.summaryLabel}>Portfolio Value</Text>
        <Text style={styles.summaryValue}>
          {formatCurrency(summary.totalValue)}
        </Text>
        <View style={styles.summaryRow}>
          <View>
            <Text style={styles.summarySubLabel}>Total P&L</Text>
            <Text
              style={[
                styles.summarySubValue,
                { color: summary.totalPnl >= 0 ? '#A7F3D0' : '#FCA5A5' },
              ]}>
              {summary.totalPnl >= 0 ? '+' : ''}
              {formatCurrency(summary.totalPnl)}
            </Text>
          </View>
          <View>
            <Text style={styles.summarySubLabel}>P&L %</Text>
            <Text
              style={[
                styles.summarySubValue,
                {
                  color:
                    summary.totalPnlPercent >= 0 ? '#A7F3D0' : '#FCA5A5',
                },
              ]}>
              {formatPercent(summary.totalPnlPercent)}
            </Text>
          </View>
          <View>
            <Text style={styles.summarySubLabel}>Invested</Text>
            <Text style={[styles.summarySubValue, { color: '#C7D2FE' }]}>
              {formatCurrency(summary.totalInvested)}
            </Text>
          </View>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <TouchableOpacity
          style={[
            styles.actionCard,
            { backgroundColor: theme.colors.surface },
          ]}
          // @ts-ignore
          onPress={() =>
            navigation.navigate('Portfolio', {
              screen: 'PortfolioDetail',
              params: {
                portfolioId: portfolios[0]?.id || '',
              },
            })
          }
          activeOpacity={0.7}>
          <Text style={styles.actionIcon}>➕</Text>
          <Text
            style={[styles.actionLabel, { color: theme.colors.text }]}>
            Add Holding
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.actionCard,
            { backgroundColor: theme.colors.surface },
          ]}
          // @ts-ignore
          onPress={() => navigation.navigate('Market')}
          activeOpacity={0.7}>
          <Text style={styles.actionIcon}>📊</Text>
          <Text
            style={[styles.actionLabel, { color: theme.colors.text }]}>
            View Market
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.actionCard,
            { backgroundColor: theme.colors.surface },
          ]}
          // @ts-ignore
          onPress={() => navigation.navigate('Alerts')}
          activeOpacity={0.7}>
          <Text style={styles.actionIcon}>🔔</Text>
          <Text
            style={[styles.actionLabel, { color: theme.colors.text }]}>
            Set Alert
          </Text>
        </TouchableOpacity>
      </View>

      {/* Top Performing Holdings */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Top Performers
        </Text>
        {topPerformers.length > 0 ? (
          topPerformers.map((holding) => (
            <HoldingItem key={holding.id} holding={holding} />
          ))
        ) : (
          <EmptyState
            icon="💼"
            title="No holdings yet"
            description="Add your first holding to start tracking"
          />
        )}
      </View>

      {/* Recent Alerts */}
      {activeAlerts.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Recent Alerts
          </Text>
          {activeAlerts.map((alert) => (
            <View
              key={alert.id}
              style={[
                styles.alertItem,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ]}>
              <View style={styles.alertLeft}>
                <Text style={{ fontSize: 16 }}>🔔</Text>
                <View>
                  <Text
                    style={[
                      styles.alertSymbol,
                      { color: theme.colors.text },
                    ]}>
                    {alert.symbol}
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.textSecondary,
                      fontSize: 12,
                    }}>
                    {alert.alertType === 'above'
                      ? `Above Rs. ${alert.targetPrice?.toFixed(2)}`
                      : alert.alertType === 'below'
                        ? `Below Rs. ${alert.targetPrice?.toFixed(2)}`
                        : `${alert.targetPercent}% change`}
                  </Text>
                </View>
              </View>
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontSize: 12,
                }}>
                Rs. {alert.currentPrice.toFixed(2)}
              </Text>
            </View>
          ))}
        </View>
      )}

      <View style={{ height: 80 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.md,
  },
  greeting: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
    paddingTop: Spacing.md,
  },
  greetingText: {
    fontSize: 14,
  },
  userName: {
    fontSize: 22,
    fontWeight: '700',
    marginTop: 2,
  },
  indexBadge: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  summaryCard: {
    borderRadius: 16,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    elevation: 2,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  summaryLabel: {
    color: '#C7D2FE',
    fontSize: 13,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  summaryValue: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '700',
    marginTop: 4,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.15)',
  },
  summarySubLabel: {
    color: '#C7D2FE',
    fontSize: 11,
    marginBottom: 2,
  },
  summarySubValue: {
    fontSize: 15,
    fontWeight: '600',
  },
  quickActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  actionCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderRadius: 12,
    elevation: 1,
    shadowColor: 'rgba(0,0,0,0.04)',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 2,
  },
  actionIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  actionLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  section: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: Spacing.md,
  },
  alertItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: Spacing.xs,
  },
  alertLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  alertSymbol: {
    fontSize: 14,
    fontWeight: '600',
  },
});