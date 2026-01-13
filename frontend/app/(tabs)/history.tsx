import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  SafeAreaView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/services/api';
import { format } from 'date-fns';

const BUCKET_ICONS: { [key: string]: any } = {
  khana: 'restaurant',
  ghar: 'home',
  safar: 'car',
  zarurat: 'cart',
  bachaav: 'shield-checkmark',
};

export default function HistoryScreen() {
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [transactions, setTransactions] = useState<any[]>([]);

  const loadData = async () => {
    if (!user) return;
    try {
      const data = await api.getTransactions(user.id, 30);
      setTransactions(data);
    } catch (error) {
      console.error('Error loading transactions:', error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [user])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleDelete = async (id: string) => {
    Alert.alert(
      'Delete Transaction',
      'Are you sure you want to delete this transaction?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.deleteTransaction(id);
              loadData();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete transaction');
            }
          },
        },
      ]
    );
  };

  const renderTransaction = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={[styles.transactionCard, item.is_first_loss && styles.firstLossCard]}
      onLongPress={() => handleDelete(item.id)}
    >
      <View style={styles.transactionIcon}>
        {item.type === 'in' ? (
          <Ionicons name="arrow-down-circle" size={32} color="#10b981" />
        ) : (
          <Ionicons
            name={BUCKET_ICONS[item.bucket] || 'cash'}
            size={24}
            color={item.value_type === 'waste' ? '#ef4444' : item.value_type === 'value' ? '#10b981' : '#6366f1'}
          />
        )}
      </View>
      <View style={styles.transactionInfo}>
        <Text style={styles.transactionDesc}>
          {item.description || (item.type === 'in' ? 'Money In' : item.bucket || 'Expense')}
        </Text>
        <Text style={styles.transactionDate}>
          {format(new Date(item.created_at), 'MMM d, h:mm a')}
        </Text>
        {item.is_first_loss && (
          <Text style={styles.firstLossLabel}>First unnecessary spend today</Text>
        )}
      </View>
      <Text
        style={[
          styles.transactionAmount,
          item.type === 'in' ? styles.amountIn : styles.amountOut,
        ]}
      >
        {item.type === 'in' ? '+' : '-'}₹{item.amount.toLocaleString('en-IN')}
      </Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Transaction History</Text>
        <Text style={styles.subtitle}>Last 30 days</Text>
      </View>

      <FlatList
        data={transactions}
        renderItem={renderTransaction}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6366f1" />
        }
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="receipt-outline" size={64} color="#374151" />
            <Text style={styles.emptyText}>No transactions yet</Text>
            <Text style={styles.emptySubtext}>Add your first transaction to start tracking</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
  header: {
    padding: 20,
    paddingTop: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  subtitle: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 4,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  transactionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  firstLossCard: {
    borderWidth: 1,
    borderColor: '#f59e0b',
  },
  transactionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#374151',
    alignItems: 'center',
    justifyContent: 'center',
  },
  transactionInfo: {
    flex: 1,
    marginLeft: 12,
  },
  transactionDesc: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  transactionDate: {
    color: '#6b7280',
    fontSize: 12,
    marginTop: 2,
  },
  firstLossLabel: {
    color: '#f59e0b',
    fontSize: 11,
    marginTop: 4,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  amountIn: {
    color: '#10b981',
  },
  amountOut: {
    color: '#ef4444',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    color: '#9ca3af',
    fontSize: 18,
    marginTop: 16,
  },
  emptySubtext: {
    color: '#6b7280',
    fontSize: 14,
    marginTop: 8,
  },
});
