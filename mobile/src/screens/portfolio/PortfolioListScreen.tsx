import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchPortfolios, createPortfolio } from '@/store/slices/portfolioSlice';
import { useTheme } from '@/theme/theme';
import { Spacing } from '@/theme/spacing';
import PortfolioCard from '@/components/common/PortfolioCard';
import FAB from '@/components/common/FAB';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import EmptyState from '@/components/common/EmptyState';
import Toast from 'react-native-toast-message';

type RootStackParamList = {
  PortfolioDetail: { portfolioId: string };
};

export default function PortfolioListScreen() {
  const dispatch = useAppDispatch();
  const { portfolios, loading } = useAppSelector((state) => state.portfolio);
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { theme } = useTheme();

  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(async () => {
    try {
      await dispatch(fetchPortfolios()).unwrap();
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to load portfolios' });
    }
  }, [dispatch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  const handleCreatePortfolio = useCallback(async () => {
    if (!newName.trim()) {
      Toast.show({ type: 'error', text1: 'Please enter a portfolio name' });
      return;
    }
    setCreating(true);
    try {
      await dispatch(
        createPortfolio({
          name: newName.trim(),
          description: newDesc.trim() || undefined,
        }),
      ).unwrap();
      Toast.show({ type: 'success', text1: 'Portfolio created!' });
      setModalVisible(false);
      setNewName('');
      setNewDesc('');
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to create portfolio' });
    } finally {
      setCreating(false);
    }
  }, [newName, newDesc, dispatch]);

  const handlePortfolioPress = useCallback(
    (portfolioId: string) => {
      navigation.navigate('PortfolioDetail', { portfolioId });
    },
    [navigation],
  );

  if (loading && portfolios.length === 0) {
    return <LoadingSpinner fullScreen />;
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
          My Portfolios
        </Text>
        <Text style={[styles.headerCount, { color: theme.colors.textSecondary }]}>
          {portfolios.length} {portfolios.length === 1 ? 'portfolio' : 'portfolios'}
        </Text>
      </View>

      <FlatList
        data={portfolios}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <PortfolioCard
            portfolio={item}
            onPress={() => handlePortfolioPress(item.id)}
          />
        )}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <EmptyState
            icon="💼"
            title="No Portfolios Yet"
            description="Create your first portfolio to start tracking your investments"
            actionLabel="Create Portfolio"
            onAction={() => setModalVisible(true)}
          />
        }
        contentContainerStyle={styles.listContent}
      />

      <FAB onPress={() => setModalVisible(true)} />

      {/* Create Portfolio Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalContainer}>
            <View
              style={[
                styles.modalContent,
                { backgroundColor: theme.colors.surface },
              ]}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                New Portfolio
              </Text>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.colors.text }]}>
                  Name *
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: theme.colors.background,
                      color: theme.colors.text,
                      borderColor: theme.colors.border,
                    },
                  ]}
                  value={newName}
                  onChangeText={setNewName}
                  placeholder="e.g. Main Portfolio"
                  placeholderTextColor={theme.colors.textSecondary}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.colors.text }]}>
                  Description
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    styles.textArea,
                    {
                      backgroundColor: theme.colors.background,
                      color: theme.colors.text,
                      borderColor: theme.colors.border,
                    },
                  ]}
                  value={newDesc}
                  onChangeText={setNewDesc}
                  placeholder="Optional description"
                  placeholderTextColor={theme.colors.textSecondary}
                  multiline
                  numberOfLines={3}
                />
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[
                    styles.cancelBtn,
                    { borderColor: theme.colors.border },
                  ]}
                  onPress={() => setModalVisible(false)}>
                  <Text style={{ color: theme.colors.text, fontWeight: '500' }}>
                    Cancel
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.createBtn,
                    { backgroundColor: theme.colors.primary },
                  ]}
                  onPress={handleCreatePortfolio}
                  disabled={creating}>
                  {creating ? (
                    <Text style={styles.createBtnText}>Creating...</Text>
                  ) : (
                    <Text style={styles.createBtnText}>Create</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
  },
  headerCount: {
    fontSize: 13,
    marginTop: 2,
  },
  listContent: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 100,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    maxHeight: '80%',
  },
  modalContent: {
    borderRadius: 20,
    padding: Spacing.lg,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: Spacing.lg,
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: Spacing.md,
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
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  cancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  createBtn: {
    flex: 1,
    height: 48,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  createBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});