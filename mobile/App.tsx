import React, { useEffect, useMemo } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Provider, useDispatch } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { NavigationContainer } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import store, { persistor } from '@/store/store';
import AppNavigator from '@/navigation/AppNavigator';
import { ThemeProvider, useTheme } from '@/theme/theme';
import { loadUser } from '@/store/slices/authSlice';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import socketService from '@/services/socket.service';

function AppContent() {
  const dispatch = useDispatch();
  const { theme } = useTheme();

  const themeMemo = useMemo(
    () => ({
      dark: theme.isDark,
      colors: {
        primary: theme.colors.primary,
        background: theme.colors.background,
        card: theme.colors.surface,
        text: theme.colors.text,
        border: theme.colors.border,
        notification: theme.colors.error,
      },
    }),
    [theme],
  );

  useEffect(() => {
    const { isAuthenticated, accessToken } = store.getState().auth;
    if (isAuthenticated && accessToken) {
      dispatch(loadUser());
      socketService.connect(accessToken);
    }
    return () => {
      socketService.disconnect();
    };
  }, [dispatch]);

  return (
    <NavigationContainer theme={themeMemo}>
      <AppNavigator />
      <Toast
        ref={(ref) => Toast.setRef(ref)}
        topOffset={40}
        config={{
          success: {
            backgroundColor: '#10B981',
            textColor: '#FFFFFF',
            titleFontSize: 14,
          },
          error: {
            backgroundColor: '#EF4444',
            textColor: '#FFFFFF',
            titleFontSize: 14,
          },
          info: {
            backgroundColor: '#3B82F6',
            textColor: '#FFFFFF',
            titleFontSize: 14,
          },
        }}
      />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <Provider store={store}>
          <PersistGate
            loading={<LoadingSpinner fullScreen />}
            persistor={persistor}>
            <ThemeProvider>
              <AppContent />
            </ThemeProvider>
          </PersistGate>
        </Provider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}