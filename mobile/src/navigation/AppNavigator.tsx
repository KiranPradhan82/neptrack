import React, { useEffect } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAppSelector } from '@/store/hooks';
import AuthNavigator from '@/navigation/AuthNavigator';
import MainTabNavigator from '@/navigation/MainTabNavigator';
import SettingsScreen from '@/screens/profile/SettingsScreen';

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  Settings: undefined;
};

const RootStack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  const { isAuthenticated, loading } = useAppSelector((state) => state.auth);

  return (
    <RootStack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'fade',
      }}>
      {isAuthenticated ? (
        <RootStack.Group>
          <RootStack.Screen name="Main" component={MainTabNavigator} />
          <RootStack.Screen
            name="Settings"
            component={SettingsScreen}
            options={{ animation: 'slide_from_right' }}
          />
        </RootStack.Group>
      ) : (
        <RootStack.Screen name="Auth" component={AuthNavigator} />
      )}
    </RootStack.Navigator>
  );
}