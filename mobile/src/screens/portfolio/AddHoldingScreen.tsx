import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { addHolding, fetchPortfolioDetail } from '@/store/slices/portfolioSlice';
import { useTheme } from '@/theme/theme';
import { Spacing } from '@/theme/spacing';
import Header from '@/components/common/Header';
import { StockPrice } from '@/types';
import { market_service } from '@/services/market.service';
import Toast from 'react-native-toast-message';

type PortfolioStackParamList = {
  AddHolding: { portfolioId: string };
  PortfolioDetail: { portfolioId: string };
};

export default function AddHoldingScreen() {
  const { theme } = useTheme();
  const dispatch = useAppDispatch();
  const navigation =
    useNavigation<NativeStackNavigationProp<PortfolioStackParamList>>();
  const route = useRoute<RouteProp<PortfolioStackParamList, 'AddHolding'>>();
  const { portfolioId } = route.params;

  const [symbol, setSymbol] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [buyPrice, setBuyPrice] = useState('');
  const [buyDate, setBuyDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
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
          // Silent fail for search
        }
      }, 400);
    },
    [],
  );

  const selectStock = useCallback((stock: StockPrice) => {
    setSymbol(stock.symbol);
    setCompanyName(stock.companyName || '');
    setBuyPrice(stock.close.toString());
    setShowSearch(false);
  }, []);

  const handleSave = useCallback(async () => {
    if (!symbol.trim()) {
      Toast.show({ type: 'error', text1: 'Please select a stock' });
      return;
    }
    if (!quantity || Number(quantity) <= 0) {
      Toast.show({ type: 'error', text1: 'Enter a valid quantity' });
      return;
    }
    if (!buyPrice || Number(buyPrice) <= 0) {
      Toast.show({ type: 'error', text1: 'Enter a valid buy price' });
      return;
    }

    setSaving(true);
    try {
      await dispatch(
        addHolding({
          id: Date.now().toString(),
          portfolioId,
          symbol: symbol.trim(),
          companyName: companyName || undefined,
          quantity: Number(quantity),
          buyPrice: Number(buyPrice),
          currentPrice: Number(buyPrice),
          totalInvested: Number(quantity) * Number(buyPrice),
          currentValue: Number(quantity) * Number(buyPrice),
          pnl: 0,
          pnlPercent: 0,
          change: 0,
          changePercent: 0,
        }),
      );
      Toast.show({ type: 'success', text1: 'Holding added!' });
      navigation.navigate('PortfolioDetail', { portfolioId });
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to add holding' });
    } finally {
      setSaving(false);
    }
  }, [symbol, companyName, quantity, buyPrice, buyDate, notes, portfolioId, dispatch, navigation]);

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <Header
        title="Add Holding"
        onBack={() => navigation.goBack()}
      />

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
                  shadowColor: theme.colors.shadow,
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

        {/* Quantity */}
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.colors.text }]}>
            Quantity (Shares) *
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
            value={quantity}
            onChangeText={setQuantity}
            placeholder="e.g. 100"
            placeholderTextColor={theme.colors.textSecondary}
            keyboardType="numeric"
          />
        </View>

        {/* Buy Price */}
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.colors.text }]}>
            Buy Price (Rs.) *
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
            value={buyPrice}
            onChangeText={setBuyPrice}
            placeholder="e.g. 550.00"
            placeholderTextColor={theme.colors.textSecondary}
            keyboardType="decimal-pad"
          />
        </View>

        {/* Buy Date */}
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.colors.text }]}>
            Buy Date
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
            value={buyDate}
            onChangeText={setBuyDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={theme.colors.textSecondary}
            keyboardType="numeric"
          />
        </View>

        {/* Notes */}
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.colors.text }]}>
            Notes (Optional)
          </Text>
          <TextInput
            style={[
              styles.input,
              styles.textArea,
              {
                backgroundColor: theme.colors.surface,
                color: theme.colors.text,
                borderColor: theme.colors.border,
              },
            ]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Any notes about this investment"
            placeholderTextColor={theme.colors.textSecondary}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
        </View>

        {/* Save Button */}
        <TouchableOpacity
          style={[styles.saveBtn, { backgroundColor: theme.colors.primary }]}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.8}>
          <Text style={styles.saveBtnText}>
            {saving ? 'Saving...' : 'Add Holding'}
          </Text>
        </TouchableOpacity>

        {quantity && buyPrice && (
          <Text
            style={[
              styles.totalHint,
              { color: theme.colors.textSecondary },
            ]}>
            Total Investment: Rs.{' '}
            {(Number(quantity) * Number(buyPrice)).toLocaleString('en-IN', {
              minimumFractionDigits: 2,
            })}
          </Text>
        )}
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
  textArea: {
    height: 80,
    paddingTop: Spacing.md,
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
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 4,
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
  saveBtn: {
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  totalHint: {
    textAlign: 'center',
    fontSize: 13,
    marginTop: Spacing.sm,
  },
});