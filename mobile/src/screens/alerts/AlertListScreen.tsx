import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setAlerts, removeAlert } from '@/store/slices/alertsSlice';
import { useTheme } from '@/theme/theme';
import { Spacing } from '@/theme/spacing';
import { formatDate } from '@/utils/formatters';
import { alert_service } from '@/services/alert.service';
import FAB from '@/components/common/FAB';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import EmptyState from '@/components/common/EmptyState';
import Toast from 'react-native-toast-message';
import { Alert as AlertType } from '@/types';

type RootStackParamList = {
  CreateAlert: { symbol?: string };
  StockDetail: { symbol: string };
};

export default function AlertListScreen() {
  const dispatch = useAppDispatch();
  const { alerts, loading } = useAppSelector((state) => state.alerts);
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { theme } = useTheme();

  const [refreshing, setRefreshing] = useState(false);
  const [showTriggered, setShowTriggered] = useState(false);

  const activeAlerts = alerts.filter((a) => a.isActive && !a.isTriggered);
  const triggeredAlerts = alerts.filter((a) => a.isTriggered);

  const loadAlerts = useCallback(async () => {
    try {
      const data = await alert_service.getAlerts();
      dispatch(setAlerts(data));
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to load alerts' });
    }
  }, [dispatch]);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadAlerts();
    setRefreshing(false);
  }, [loadAlerts]);

  const handleDelete = useCallback(
    (id: string) => {
      Alert.alert('Delete Alert', 'Are you sure you want to delete this alert?', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await alert_service.deleteAlert(id);
              dispatch(removeAlert(id));
              Toast.show({ type: 'success', text1: 'Alert deleted' });
            } catch {
              Toast.show({ type: 'error', text1: 'Failed to delete alert' });
            }
          },
        },
      ]);
    },
    [dispatch],
  );

  const renderAlert = useCallback(
    ({ item }: { item: AlertType }) => {
      const typeLabel =
        item.alertType === 'above'
          ? `Above Rs. ${item.targetPrice?.toFixed(2)}`
          : item.alertType === 'below'
            ? `Below Rs. ${item.targetPrice?.toFixed(2)}`
            : `${item.targetPercent}% change`;

      return (
        <TouchableOpacity
          style={[
            styles.alertItem,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
          onLongPress={() => handleDelete(item.id)}
          activeOpacity={0.7}>
          <View style={styles.alertIconCol}>
            <View
              style={[
                styles.alertIconBg,
                {
                  backgroundColor:
                    item.alertType === 'above'
                      ? theme.colors.profitBg
                      : item.alertType === 'below'
                        ? theme.colors.lossBg
                        : theme.colors.infoBg,
                },
              ]}>
              <Text style={{ fontSize: 16 }}>
                {item.alertType === 'above'
                  ? '⬆️'
                  : item.alertType === 'below'
                    ? '⬇️'
                    : '📊'}
              </Text>
            </View>
          </View>
          <View style={styles.alertInfo}>
            <Text style={[styles.alertSymbol, { color: theme.colors.text }]}>
              {item.symbol}
            </Text>
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: 13,
                marginTop: 2,
              }}>
              {typeLabel}
            </Text>
          </View>
          <View style={styles.alertRight}>
            <Text
              style={{ color: theme.colors.text, fontSize: 14, fontWeight: '500' }}>
              Rs. {item.currentPrice.toFixed(2)}
            </Text>
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: 11,
                marginTop: 2,
              }}>
              {formatDate(item.createdAt)}
            </Text>
          </View>
        </TouchableOpacity>
      );
    },
    [theme, handleDelete],
  );

  if (loading && alerts.length === 0) {
    return <LoadingSpinner fullScreen />;
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
          Price Alerts
        </Text>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>
          {activeAlerts.length} active
        </Text>
      </View>

      {activeAlerts.length === 0 && triggeredAlerts.length === 0 ? (
        <EmptyState
          icon="🔔"
          title="No Alerts"
          description="Set price alerts to get notified when a stock reaches your target price"
          actionLabel="Create Alert"
          onAction={() => navigation.navigate('CreateAlert')}
        />
      ) : (
        <FlatList
          data={activeAlerts}
          keyExtractor={(item) => item.id}
          renderItem={renderAlert}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListFooterComponent={
            triggeredAlerts.length > 0 ? (
              <View style={styles.triggeredSection}>
                <TouchableOpacity
                  onPress={() => setShowTriggered(!showTriggered)}>
                  <View style={styles.triggeredHeader}>
                    <Text
                      style={[
                        styles.triggeredTitle,
                        { color: theme.colors.text },
                      ]}>
                      Triggered Alerts ({triggeredAlerts.length})
                    </Text>
                    <Text style={{ color: theme.colors.textSecondary }}>
                      {showTriggered ? '▲' : '▼'}
                    </Text>
                  </View>
                </TouchableOpacity>
                {showTriggered &&
                  triggeredAlerts.map((alert) => (
                    <View
                      key={alert.id}
                      style={[
                        styles.alertItem,
                        {
                          backgroundColor: theme.colors.surface,
                          borderColor: theme.colors.border,
                          opacity: 0.6,
                        },
                      ]}>
                      <View style={styles.alertInfo}>
                        <Text
                          style={{
                            color: theme.colors.text,
                            fontWeight: '600',
                          }}>
                          {alert.symbol} - Triggered ✓
                        </Text>
                        <Text
                          style={{
                            color: theme.colors.textSecondary,
                            fontSize: 12,
                          }}>
                          {formatDate(alert.createdAt)}
                        </Text>
                      </View>
                    </View>
                  ))}
              </View>
            ) : null
          }
          contentContainerStyle={styles.listContent}
        />
      )}

      <FAB onPress={() => navigation.navigate('CreateAlert')} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 100,
  },
  alertItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: Spacing.xs,
    elevation: 1,
    shadowColor: 'rgba(0,0,0,0.03)',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 2,
  },
  alertIconCol: {
    marginRight: Spacing.md,
  },
  alertIconBg: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertInfo: {
    flex: 1,
  },
  alertSymbol: {
    fontSize: 15,
    fontWeight: '600',
  },
  alertRight: {
    alignItems: 'flex-end',
  },
  triggeredSection: {
    marginTop: Spacing.lg,
  },
  triggeredHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  triggeredTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
});