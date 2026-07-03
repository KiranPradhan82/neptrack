import React, { useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Switch,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '@/theme/theme';
import { Spacing } from '@/theme/spacing';
import Header from '@/components/common/Header';
import Toast from 'react-native-toast-message';

export default function SettingsScreen() {
  const { theme, toggleTheme, isDark } = useTheme();
  const navigation = useNavigation();

  const [notifications, setNotifications] = React.useState(true);
  const [pushAlerts, setPushAlerts] = React.useState(true);
  const [emailAlerts, setEmailAlerts] = React.useState(false);

  const handleClearCache = useCallback(() => {
    Alert.alert(
      'Clear Cache',
      'This will clear locally cached data. You may need to re-login.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            Toast.show({ type: 'success', text1: 'Cache cleared' });
          },
        },
      ],
    );
  }, []);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Header title="Settings" onBack={() => navigation.goBack()} />

      {/* Appearance */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Appearance
        </Text>
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}>
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={{ fontSize: 16 }}>🌙</Text>
              <View style={{ marginLeft: Spacing.md }}>
                <Text
                  style={{ color: theme.colors.text, fontSize: 15, fontWeight: '500' }}>
                  Dark Mode
                </Text>
                <Text
                  style={{
                    color: theme.colors.textSecondary,
                    fontSize: 12,
                    marginTop: 2,
                  }}>
                  Switch between light and dark theme
                </Text>
              </View>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{
                false: theme.colors.border,
                true: theme.colors.primary,
              }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>
      </View>

      {/* Notifications */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Notifications
        </Text>
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}>
          <View
            style={[
              styles.settingRow,
              { borderBottomColor: theme.colors.border },
            ]}>
            <View style={styles.settingInfo}>
              <Text style={{ fontSize: 16 }}>🔔</Text>
              <View style={{ marginLeft: Spacing.md }}>
                <Text
                  style={{ color: theme.colors.text, fontSize: 15, fontWeight: '500' }}>
                  Push Notifications
                </Text>
                <Text
                  style={{
                    color: theme.colors.textSecondary,
                    fontSize: 12,
                    marginTop: 2,
                  }}>
                  Receive alert notifications
                </Text>
              </View>
            </View>
            <Switch
              value={notifications}
              onValueChange={setNotifications}
              trackColor={{
                false: theme.colors.border,
                true: theme.colors.primary,
              }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View
            style={[
              styles.settingRow,
              { borderBottomColor: theme.colors.border },
            ]}>
            <View style={styles.settingInfo}>
              <Text style={{ fontSize: 16 }}>💰</Text>
              <View style={{ marginLeft: Spacing.md }}>
                <Text
                  style={{ color: theme.colors.text, fontSize: 15, fontWeight: '500' }}>
                  Price Alert Notifications
                </Text>
                <Text
                  style={{
                    color: theme.colors.textSecondary,
                    fontSize: 12,
                    marginTop: 2,
                  }}>
                  Get notified when alerts trigger
                </Text>
              </View>
            </View>
            <Switch
              value={pushAlerts}
              onValueChange={setPushAlerts}
              trackColor={{
                false: theme.colors.border,
                true: theme.colors.primary,
              }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={{ fontSize: 16 }}>📧</Text>
              <View style={{ marginLeft: Spacing.md }}>
                <Text
                  style={{ color: theme.colors.text, fontSize: 15, fontWeight: '500' }}>
                  Email Alerts
                </Text>
                <Text
                  style={{
                    color: theme.colors.textSecondary,
                    fontSize: 12,
                    marginTop: 2,
                  }}>
                  Receive alerts via email
                </Text>
              </View>
            </View>
            <Switch
              value={emailAlerts}
              onValueChange={setEmailAlerts}
              trackColor={{
                false: theme.colors.border,
                true: theme.colors.primary,
              }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>
      </View>

      {/* General */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          General
        </Text>
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}>
          <TouchableOpacity
            style={[
              styles.settingRow,
              { borderBottomColor: theme.colors.border },
            ]}>
            <View style={styles.settingInfo}>
              <Text style={{ fontSize: 16 }}>💱</Text>
              <View style={{ marginLeft: Spacing.md }}>
                <Text
                  style={{ color: theme.colors.text, fontSize: 15, fontWeight: '500' }}>
                  Default Currency
                </Text>
              </View>
            </View>
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: 14,
                fontWeight: '500',
              }}>
              NPR (Rs.)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.settingRow} onPress={handleClearCache}>
            <View style={styles.settingInfo}>
              <Text style={{ fontSize: 16 }}>🧹</Text>
              <View style={{ marginLeft: Spacing.md }}>
                <Text
                  style={{ color: theme.colors.text, fontSize: 15, fontWeight: '500' }}>
                  Clear Cache
                </Text>
                <Text
                  style={{
                    color: theme.colors.textSecondary,
                    fontSize: 12,
                    marginTop: 2,
                  }}>
                  Clear local cached data
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* About */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          About
        </Text>
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}>
          <View
            style={[
              styles.settingRow,
              { borderBottomColor: theme.colors.border },
            ]}>
            <View style={styles.settingInfo}>
              <Text style={{ fontSize: 16 }}>📱</Text>
              <View style={{ marginLeft: Spacing.md }}>
                <Text
                  style={{ color: theme.colors.text, fontSize: 15, fontWeight: '500' }}>
                  App Version
                </Text>
              </View>
            </View>
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: 14,
              }}>
              1.0.0
            </Text>
          </View>
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={{ fontSize: 16 }}>📄</Text>
              <View style={{ marginLeft: Spacing.md }}>
                <Text
                  style={{ color: theme.colors.text, fontSize: 15, fontWeight: '500' }}>
                  Terms & Privacy Policy
                </Text>
              </View>
            </View>
            <Text style={{ color: theme.colors.textSecondary }}>›</Text>
          </View>
        </View>
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  section: {
    marginBottom: Spacing.lg,
    marginTop: Spacing.md,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
  },
  card: {
    marginHorizontal: Spacing.md,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});