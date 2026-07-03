import React from 'react';
import { createStackNavigator } from '@react-navigation/native-stack';
import { View, Text } from 'react-native';

// Portfolio screens
import PortfolioListScreen from '@/screens/portfolio/PortfolioListScreen';
import PortfolioDetailScreen from '@/screens/portfolio/PortfolioDetailScreen';
import AddHoldingScreen from '@/screens/portfolio/AddHoldingScreen';
import HoldingDetailScreen from '@/screens/portfolio/HoldingDetailScreen';

export type PortfolioStackParamList = {
  PortfolioList: undefined;
  PortfolioDetail: { portfolioId: string };
  AddHolding: { portfolioId: string };
  HoldingDetail: { holdingId: string; portfolioId: string };
};

const PortfolioStack = createStackNavigator<PortfolioStackParamList>();

export default function PortfolioNavigator() {
  return (
    <PortfolioStack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}>
      <PortfolioStack.Screen name="PortfolioList" component={PortfolioListScreen} />
      <PortfolioStack.Screen name="PortfolioDetail" component={PortfolioDetailScreen} />
      <PortfolioStack.Screen name="AddHolding" component={AddHoldingScreen} />
      <PortfolioStack.Screen name="HoldingDetail" component={HoldingDetailScreen} />
    </PortfolioStack.Navigator>
  );
}