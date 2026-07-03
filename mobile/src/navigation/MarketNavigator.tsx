import React from 'react';
import { createStackNavigator } from '@react-navigation/native-stack';

// Market screens
import MarketOverviewScreen from '@/screens/market/MarketOverviewScreen';
import StockDetailScreen from '@/screens/market/StockDetailScreen';
import StockSearchScreen from '@/screens/market/StockSearchScreen';

export type MarketStackParamList = {
  MarketOverview: undefined;
  StockDetail: { symbol: string };
  StockSearch: undefined;
};

const MarketStack = createStackNavigator<MarketStackParamList>();

export default function MarketNavigator() {
  return (
    <MarketStack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}>
      <MarketStack.Screen name="MarketOverview" component={MarketOverviewScreen} />
      <MarketStack.Screen name="StockDetail" component={StockDetailScreen} />
      <MarketStack.Screen name="StockSearch" component={StockSearchScreen} />
    </MarketStack.Navigator>
  );
}