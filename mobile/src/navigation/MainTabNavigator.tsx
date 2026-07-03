import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/theme/theme';
import DashboardScreen from '@/screens/dashboard/DashboardScreen';
import PortfolioNavigator from '@/navigation/PortfolioNavigator';
import MarketNavigator from '@/navigation/MarketNavigator';
import AlertsNavigator from '@/navigation/AlertsNavigator';
import ProfileScreen from '@/screens/profile/ProfileScreen';

export type MainTabParamList = {
  Dashboard: undefined;
  Portfolio: undefined;
  Market: undefined;
  Alerts: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

function TabIcon({ label, focused }: { label: string; focused: boolean }) {
  const { theme } = useTheme();
  const icons: Record<string, string> = {
    Dashboard: '📊',
    Portfolio: '💼',
    Market: '📈',
    Alerts: '🔔',
    Profile: '👤',
  };

  return (
    <View style={styles.tabIconContainer}>
      <Text style={{ fontSize: 20 }}>{icons[label]}</Text>
      <Text
        style={[
          styles.tabLabel,
          {
            color: focused ? theme.colors.primary : theme.colors.textSecondary,
            fontWeight: focused ? '600' : '400',
          },
        ]}>
        {label}
      </Text>
    </View>
  );
}

export default function MainTabNavigator() {
  const { theme } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: [
          styles.tabBar,
          {
            backgroundColor: theme.colors.surface,
            borderTopColor: theme.colors.border,
          },
        ],
        tabBarIcon: ({ focused }) => (
          <TabIcon label={route.name} focused={focused} />
        ),
      })}>
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Portfolio" component={PortfolioNavigator} />
      <Tab.Screen name="Market" component={MarketNavigator} />
      <Tab.Screen name="Alerts" component={AlertsNavigator} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    height: 60,
    paddingTop: 4,
    paddingBottom: 4,
    borderTopWidth: 1,
    elevation: 8,
    shadowColor: 'rgba(0,0,0,0.1)',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 1,
    shadowRadius: 4,
  },
  tabIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  tabLabel: {
    fontSize: 10,
    marginTop: 2,
  },
});