import React, { useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { addAlert } from '@/store/slices/alertsSlice';
import { useTheme } from '@/theme/theme';
import { Spacing } from '@/theme/spacing';
import Header from '@/components/common/Header';
import { market_service } from '@/services/market.service';
import { alert_service } from '@/services/alert.service';
import Toast from 'react-native-toast-message';
import { StockPrice, Alert } from '@/types';

type RootStackParamList = {
  CreateAlert: { symbol?: string };
};

type AlertType = 'above' | 'below' | 'percent_change';

export default function CreateAlertScreen() {
  const { theme } = useTheme();
  const dispatch = useAppDispatch();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'CreateAlert'>>();
  const initialSymbol = route.params?.symbol || '';

  const [symbol, setSymbol] = useState(initialSymbol);
  const [companyName, setCompanyName] = useState('');
  const [alertType, setAlertType] = useState<AlertType>('above');
  const [targetPrice, setTargetPrice] = useState('');
  const [targetPercent, setTargetPercent] = useState('');
  const [searchResults, setSearchResults] = useState<StockPrice[]>([]);
  const [showSearch, setShowSearch] = useState(false);
  const [saving, setSaving] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  const handleSymbolSearch = useCallback(
    (text: string) => {
      setSymbol(text);
      if (timerRef.current) clearTimeout(timerRef.current);

      if (text.length < 2) {
        setSearchResults([]);
        setShowSearch(false);
        return;
      }

      timerRef.current = setTimeout(async () => {
        try {
          const results = await market_service.searchStocks(text);
          setSearchResults(results);
          setShowSearch(true);
        } catch {
          // silent
        }
      }, 400);
    },
    [],
  );

  const selectStock = useCallback((stock: StockPrice) => {
    setSymbol(stock.symbol);
    setCompanyName(stock.companyName || '');
    setShowSearch(false);
  }, []);

  const handleSave = useCallback(async () => {
    if (!symbol.trim()) {
      Toast.show({ type: 'error', text1: 'Please select a stock' });
      return;
    }
    if (
      alertType !== 'percent_change' &&
      (!targetPrice || Number(targetPrice) <= 0)
    ) {
      Toast.show({ type: 'error', text1: 'Enter a valid target price' });
      return;
    }
    if (
      alertType === 'percent_change' &&
      (!targetPercent || Number(targetPercent) <= 0)
    ) {
      Toast.show({
        type: 'error',
        text1: 'Enter a valid percent change',
      });
      return;
    }

    setSaving(true);
    try {
      const newAlert: Alert = {
        id: Date.now().toString(),
        symbol: symbol.trim().toUpperCase(),
        alertType,
        targetPrice:
          alertType !== 'percent_change'
            ? Number(targetPrice)
            : undefined,
        targetPercent:
          alertType === 'percent_change'
            ? Number(targetPercent)
            : undefined,
        currentPrice: 0,
        isTriggered: false,
        isActive: true,
        createdAt: new Date().toISOString(),
      };

      dispatch(addAlert(newAlert));
      Toast.show({ type: 'success', text1: 'Alert created!' });
      navigation.goBack();
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to create alert' });
    } finally {
      setSaving(false);
    }
  }, [
    symbol,
    alertType,
    targetPrice,
    targetPercent,
    dispatch,
    navigation,
  ]);

  const alertTypes: { key: AlertType; label: string; icon: string }[] = [
    { key: 'above', label: 'Price Above', icon: '⬆️' },
    { key: 'below', label: 'Price Below', icon: '⬇️' },
    { key: 'percent_change', label: '% Change', icon: '📊' },
  ];

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <Header title="Create Alert" onBack={() => navigation.goBack()} />

      <View style={styles.content}>
        {/* Symbol Search */}
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.colors.text }]}>
            Stock Symbol *
          </Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.colors.surface,
                color: theme.colors.text,
                borderColor: theme.colors.border,
              },
            ]}
            value={symbol}
            onChangeText={handleSymbolSearch}
            placeholder="Search symbol (e.g. NABIL)"
            placeholderTextColor={theme.colors.textSecondary}
            autoCapitalize="characters"
            autoCorrect={false}
          />
          {showSearch && searchResults.length > 0 && (
            <View
              style={[
                styles.searchResults,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ]}>
              <FlatList
                data={searchResults.slice(0, 5)}
                keyExtractor={(item) => item.symbol}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.searchItem}
                    onPress={() => selectStock(item)}>
                    <View>
                      <Text
                        style={[
                          styles.searchSymbol,
                          { color: theme.colors.text },
                        ]}>
                        {item.symbol}
                      </Text>
                      {item.companyName && (
                        <Text
                          style={{
                            color: theme.colors.textSecondary,
                            fontSize: 12,
                          }}>
                          {item.companyName}
                        </Text>
                      )}
                    </View>
                    <Text
                      style={{ color: theme.colors.text, fontSize: 14 }}>
                      Rs. {item.close.toFixed(2)}
                    </Text>
                  </TouchableOpacity>
                )}
              />
            </View>
          )}
        </View>

        {/* Alert Type Selector */}
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.colors.text }]}>
            Alert Type *
          </Text>
          <View style={styles.typeRow}>
            {alertTypes.map((at) => (
              <TouchableOpacity
                key={at.key}
                style={[
                  styles.typeBtn,
                  {
                    backgroundColor:
                      alertType === at.key
                        ? theme.colors.primary
                        : theme.colors.surface,
                    borderColor:
                      alertType === at.key
                        ? theme.colors.primary
                        : theme.colors.border,
                  },
                ]}
                onPress={() => setAlertType(at.key)}>
                <Text style={{ fontSize: 16, marginRight: 4 }}>{at.icon}</Text>
                <Text
                  style={{
                    color:
                      alertType === at.key
                        ? '#FFFFFF'
                        : theme.colors.text,
                    fontSize: 13,
                    fontWeight: '500',
                  }}>
                  {at.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Target Value */}
        {alertType !== 'percent_change' ? (
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: theme.colors.text }]}>
              Target Price (Rs.) *
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.colors.surface,
                  color: theme.colors.text,
                  borderColor: theme.colors.border,
                },
              ]}
              value={targetPrice}
              onChangeText={setTargetPrice}
              placeholder="e.g. 600.00"
              placeholderTextColor={theme.colors.textSecondary}
              keyboardType="decimal-pad"
            />
          </View>
        ) : (
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: theme.colors.text }]}>
              Target Percent Change (%) *
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.colors.surface,
                  color: theme.colors.text,
                  borderColor: theme.colors.border,
                },
              ]}
              value={targetPercent}
              onChangeText={setTargetPercent}
              placeholder="e.g. 5.0"
              placeholderTextColor={theme.colors.textSecondary}
              keyboardType="decimal-pad"
            />
          </View>
        )}

        {/* Save Button */}
        <TouchableOpacity
          style={[styles.saveBtn, { backgroundColor: theme.colors.primary }]}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.8}>
          <Text style={styles.saveBtnText}>
            {saving ? 'Creating...' : 'Create Alert'}
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: Spacing.md,
  },
  inputGroup: {
    marginBottom: Spacing.md,
    zIndex: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: Spacing.md,
    height: 50,
    fontSize: 15,
  },
  searchResults: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    maxHeight: 200,
    borderRadius: 10,
    borderWidth: 1,
    zIndex: 10,
    elevation: 4,
  },
  searchItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  searchSymbol: {
    fontSize: 14,
    fontWeight: '600',
  },
  typeRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  typeBtn: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  saveBtn: {
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});