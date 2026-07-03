import React from 'react';
import { createStackNavigator } from '@react-navigation/native-stack';

// Alert screens
import AlertListScreen from '@/screens/alerts/AlertListScreen';
import CreateAlertScreen from '@/screens/alerts/CreateAlertScreen';

export type AlertsStackParamList = {
  AlertList: undefined;
  CreateAlert: { symbol?: string };
};

const AlertsStack = createStackNavigator<AlertsStackParamList>();

export default function AlertsNavigator() {
  return (
    <AlertsStack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}>
      <AlertsStack.Screen name="AlertList" component={AlertListScreen} />
      <AlertsStack.Screen name="CreateAlert" component={CreateAlertScreen} />
    </AlertsStack.Navigator>
  );
}