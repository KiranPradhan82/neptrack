import React, { useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { logout } from '@/store/slices/authSlice';
import { useTheme } from '@/theme/theme';
import { Spacing } from '@/theme/spacing';
import Toast from 'react-native-toast-message';

type RootStackParamList = {
  Settings: undefined;
  Login: undefined;
};

export default function ProfileScreen() {
  const dispatch = useAppDispatch();
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { theme, toggleTheme } = useTheme();

  const handleLogout = useCallback(() => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: () => {
            dispatch(logout());
            Toast.show({ type: 'success', text1: 'Logged out' });
            // @ts-ignore
            navigation.replace('Login');
          },
        },
      ],
    );
  }, [dispatch, navigation]);

  if (!isAuthenticated || !user) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.notAuth}>
          <Text style={{ fontSize: 48, marginBottom: Spacing.md }}>🔒</Text>
          <Text style={{ color: theme.colors.text, fontSize: 16 }}>
            Please login to view your profile
          </Text>
        </View>
      </View>
    );
  }

  const menuItems = [
    {
      icon: '🎨',
      label: 'Appearance',
      subtitle: theme.isDark ? 'Dark Mode' : 'Light Mode',
      onPress: () => {
        // @ts-ignore
        navigation.navigate('Settings');
      },
    },
    {
      icon: '🔔',
      label: 'Notifications',
      subtitle: 'Manage alert notifications',
      onPress: () => {
        // @ts-ignore
        navigation.navigate('Settings');
      },
    },
    {
      icon: '🌐',
      label: 'Language',
      subtitle: 'English',
      onPress: () => {
        Toast.show({ type: 'info', text1: 'Language selection coming soon' });
      },
    },
    {
      icon: '📤',
      label: 'Export Data',
      subtitle: 'Export portfolio as CSV',
      onPress: () => {
        Toast.show({ type: 'info', text1: 'Export feature coming soon' });
      },
    },
    {
      icon: '❓',
      label: 'Help & Support',
      subtitle: 'FAQ, contact us',
      onPress: () => {
        Toast.show({ type: 'info', text1: 'Help center coming soon' });
      },
    },
    {
      icon: 'ℹ️',
      label: 'About',
      subtitle: 'Version 1.0.0',
      onPress: () => {
        Toast.show({ type: 'info', text1: 'Neptrack v1.0.0 - Nepal Stock Portfolio Manager' });
      },
    },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.scrollContent}>
      {/* Profile Header */}
      <View style={styles.profileHeader}>
        <View
          style={[
            styles.avatar,
            { backgroundColor: theme.colors.primary + '20' },
          ]}>
          <Text style={{ fontSize: 28, fontWeight: '700', color: theme.colors.primary }}>
            {user.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <Text style={[styles.profileName, { color: theme.colors.text }]}>
          {user.name}
        </Text>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 14 }}>
          {user.email}
        </Text>
        {user.isVerified && (
          <View
            style={[
              styles.verifiedBadge,
              { backgroundColor: theme.colors.successBg },
            ]}>
            <Text style={{ color: theme.colors.success, fontSize: 12, fontWeight: '600' }}>
              ✓ Verified
            </Text>
          </View>
        )}
      </View>

      {/* Quick Stats */}
      <View
        style={[
          styles.statsRow,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
        ]}>
        <View style={styles.statItem}>
          <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
            Member Since
          </Text>
          <Text
            style={{ color: theme.colors.text, fontSize: 14, fontWeight: '600', marginTop: 2 }}>
            2025
          </Text>
        </View>
        <View
          style={[styles.statDivider, { backgroundColor: theme.colors.border }]}
        />
        <View style={styles.statItem}>
          <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
            Status
          </Text>
          <Text
            style={{
              color: theme.colors.success,
              fontSize: 14,
              fontWeight: '600',
              marginTop: 2,
            }}>
            Active
          </Text>
        </View>
        <View
          style={[styles.statDivider, { backgroundColor: theme.colors.border }]}
        />
        <View style={styles.statItem}>
          <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
            Plan
          </Text>
          <Text
            style={{ color: theme.colors.text, fontSize: 14, fontWeight: '600', marginTop: 2 }}>
            Free
          </Text>
        </View>
      </View>

      {/* Menu Items */}
      <View style={styles.menuSection}>
        {menuItems.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={[
              styles.menuItem,
              {
                backgroundColor: theme.colors.surface,
                borderBottomColor: theme.colors.border,
              },
            ]}
            onPress={item.onPress}
            activeOpacity={0.7}>
            <View style={styles.menuLeft}>
              <Text style={{ fontSize: 20, marginRight: Spacing.md }}>
                {item.icon}
              </Text>
              <View>
                <Text
                  style={{ color: theme.colors.text, fontSize: 15, fontWeight: '500' }}>
                  {item.label}
                </Text>
                <Text
                  style={{
                    color: theme.colors.textSecondary,
                    fontSize: 12,
                    marginTop: 1,
                  }}>
                  {item.subtitle}
                </Text>
              </View>
            </View>
            <Text style={{ color: theme.colors.textSecondary }}>›</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Logout Button */}
      <TouchableOpacity
        style={[
          styles.logoutBtn,
          {
            backgroundColor: theme.colors.errorBg,
            borderColor: theme.colors.error,
          },
        ]}
        onPress={handleLogout}>
        <Text style={{ color: theme.colors.error, fontSize: 16, fontWeight: '600' }}>
          Logout
        </Text>
      </TouchableOpacity>

      <Text style={[styles.version, { color: theme.colors.textSecondary }]}>
        Neptrack v1.0.0
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 60,
  },
  notAuth: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileHeader: {
    alignItems: 'center',
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.lg,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  profileName: {
    fontSize: 22,
    fontWeight: '700',
  },
  verifiedBadge: {
    marginTop: Spacing.sm,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 10,
  },
  statsRow: {
    flexDirection: 'row',
    marginHorizontal: Spacing.md,
    borderRadius: 14,
    borderWidth: 1,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    marginVertical: 4,
  },
  menuSection: {
    marginHorizontal: Spacing.md,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: Spacing.lg,
  },
  menuItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoutBtn: {
    marginHorizontal: Spacing.md,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  version: {
    textAlign: 'center',
    fontSize: 12,
  },
});