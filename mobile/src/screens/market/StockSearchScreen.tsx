import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setSearchResults, clearSearch } from '@/store/slices/marketSlice';
import { useTheme } from '@/theme/theme';
import { Spacing } from '@/theme/spacing';
import { formatPercent } from '@/utils/formatters';
import { market_service } from '@/services/market.service';
import SearchInput from '@/components/common/SearchInput';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import EmptyState from '@/components/common/EmptyState';

type RootStackParamList = {
  StockDetail: { symbol: string };
};

export default function StockSearchScreen() {
  const dispatch = useAppDispatch();
  const { searchResults, loading } = useAppSelector((state) => state.market);
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { theme } = useTheme();

  const [query, setQuery] = useState('');

  const handleSearch = useCallback(
    async (text: string) => {
      setQuery(text);
      if (text.length < 2) {
        dispatch(clearSearch());
        return;
      }
      try {
        const results = await market_service.searchStocks(text);
        dispatch(setSearchResults(results));
      } catch {
        dispatch(setSearchResults([]));
      }
    },
    [dispatch],
  );

  const handleStockPress = useCallback(
    (symbol: string) => {
      navigation.navigate('StockDetail', { symbol });
    },
    [navigation],
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <SearchInput
        value={query}
        onChange={handleSearch}
        placeholder="Search by symbol or company name..."
        autoFocus
      />

      {query.length < 2 ? (
        <View style={styles.hint}>
          <Text style={{ color: theme.colors.textSecondary, fontSize: 14 }}>
            Type at least 2 characters to search
          </Text>
        </View>
      ) : searchResults.length === 0 && !loading ? (
        <EmptyState
          icon="🔍"
          title="No results found"
          description={`No stocks matching "${query}"`}
        />
      ) : (
        <FlatList
          data={searchResults}
          keyExtractor={(item) => item.symbol}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.resultItem,
                {
                  backgroundColor: theme.colors.surface,
                  borderBottomColor: theme.colors.border,
                },
              ]}
              onPress={() => handleStockPress(item.symbol)}
              activeOpacity={0.7}>
              <View style={styles.resultInfo}>
                <Text style={[styles.symbol, { color: theme.colors.text }]}>
                  {item.symbol}
                </Text>
                {item.companyName && (
                  <Text
                    style={{
                      color: theme.colors.textSecondary,
                      fontSize: 12,
                    }}
                    numberOfLines={1}>
                    {item.companyName}
                  </Text>
                )}
              </View>
              <View style={styles.resultRight}>
                <Text
                  style={{ color: theme.colors.text, fontWeight: '600', fontSize: 14 }}>
                  Rs. {item.close.toFixed(2)}
                </Text>
                <Text
                  style={{
                    color:
                      item.change >= 0
                        ? theme.colors.profit
                        : theme.colors.loss,
                    fontSize: 12,
                    fontWeight: '500',
                  }}>
                  {formatPercent(item.changePercent)}
                </Text>
              </View>
            </TouchableOpacity>
          )}
          contentContainerStyle={styles.listContent}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  hint: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingTop: Spacing.sm,
  },
  resultItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
  },
  resultInfo: {
    flex: 1,
    marginRight: Spacing.md,
  },
  symbol: {
    fontSize: 15,
    fontWeight: '600',
  },
  resultRight: {
    alignItems: 'flex-end',
  },
});