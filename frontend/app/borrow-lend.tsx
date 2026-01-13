import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../src/context/AuthContext';
import { api } from '../src/services/api';

export default function BorrowLend() {
  const router = useRouter();
  const { user } = useAuth();
  const [records, setRecords] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [type, setType] = useState<'borrow' | 'lend'>('lend');
  const [personName, setPersonName] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [summary, setSummary] = useState({ to_receive: 0, to_pay: 0 });

  const loadData = async () => {
    if (!user) return;
    try {
      const data = await api.getBorrowLend(user.id);
      setRecords(data.records || []);
      setSummary({ to_receive: data.to_receive || 0, to_pay: data.to_pay || 0 });
    } catch (error) {
      console.error('Error loading borrow/lend:', error);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const handleSubmit = async () => {
    if (!personName.trim()) {
      Alert.alert('Error', 'Please enter the person\'s name');
      return;
    }
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    setIsLoading(true);
    try {
      await api.createBorrowLend({
        user_id: user!.id,
        person_name: personName.trim(),
        amount: parseFloat(amount),
        type,
        description,
      });
      setShowForm(false);
      setPersonName('');
      setAmount('');
      setDescription('');
      loadData();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to add record');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSettle = async (recordId: string) => {
    Alert.alert(
      'Settle',
      'Mark this as settled?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Settle',
          onPress: async () => {
            try {
              await api.settleBorrowLend(recordId);
              loadData();
            } catch (error) {
              Alert.alert('Error', 'Failed to settle');
            }
          },
        },
      ]
    );
  };

  const renderRecord = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.recordCard}
      onPress={() => handleSettle(item.id)}
    >
      <View style={styles.recordIcon}>
        <Ionicons
          name={item.type === 'lend' ? 'arrow-forward-circle' : 'arrow-back-circle'}
          size={28}
          color={item.type === 'lend' ? '#10b981' : '#ef4444'}
        />
      </View>
      <View style={styles.recordInfo}>
        <Text style={styles.recordName}>{item.person_name}</Text>
        <Text style={styles.recordType}>
          {item.type === 'lend' ? 'They owe you' : 'You owe them'}
        </Text>
        {item.description && (
          <Text style={styles.recordDesc}>{item.description}</Text>
        )}
      </View>
      <Text style={[styles.recordAmount, item.type === 'lend' ? styles.amountGreen : styles.amountRed]}>
        ₹{item.amount.toLocaleString('en-IN')}
      </Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="close" size={28} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.title}>Borrow & Lend</Text>
        <TouchableOpacity onPress={() => setShowForm(!showForm)}>
          <Ionicons name={showForm ? 'close-circle' : 'add-circle'} size={28} color="#6366f1" />
        </TouchableOpacity>
      </View>

      {/* Summary */}
      <View style={styles.summaryContainer}>
        <View style={styles.summaryCard}>
          <Ionicons name="arrow-down" size={20} color="#10b981" />
          <Text style={styles.summaryLabel}>Tumhara Paisa</Text>
          <Text style={styles.summaryLabelHint}>To Receive</Text>
          <Text style={[styles.summaryAmount, { color: '#10b981' }]}>
            ₹{summary.to_receive.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={styles.summaryCard}>
          <Ionicons name="arrow-up" size={20} color="#ef4444" />
          <Text style={styles.summaryLabel}>Unka Paisa</Text>
          <Text style={styles.summaryLabelHint}>To Pay</Text>
          <Text style={[styles.summaryAmount, { color: '#ef4444' }]}>
            ₹{summary.to_pay.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      {/* Add Form */}
      {showForm && (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.form}>
            <View style={styles.typeSelector}>
              <TouchableOpacity
                style={[styles.typeButton, type === 'lend' && styles.typeButtonActiveLend]}
                onPress={() => setType('lend')}
              >
                <Text style={[styles.typeText, type === 'lend' && styles.typeTextActive]}>I Gave</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.typeButton, type === 'borrow' && styles.typeButtonActiveBorrow]}
                onPress={() => setType('borrow')}
              >
                <Text style={[styles.typeText, type === 'borrow' && styles.typeTextActive]}>I Took</Text>
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.input}
              placeholder="Person's name"
              placeholderTextColor="#6b7280"
              value={personName}
              onChangeText={setPersonName}
            />

            <TextInput
              style={styles.input}
              placeholder="Amount"
              placeholderTextColor="#6b7280"
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
            />

            <TextInput
              style={styles.input}
              placeholder="Description (optional)"
              placeholderTextColor="#6b7280"
              value={description}
              onChangeText={setDescription}
            />

            <TouchableOpacity
              style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
              onPress={handleSubmit}
              disabled={isLoading}
            >
              <Text style={styles.submitButtonText}>
                {isLoading ? 'Adding...' : 'Add Record'}
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      )}

      {/* Records List */}
      <FlatList
        data={records}
        renderItem={renderRecord}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="swap-horizontal" size={48} color="#374151" />
            <Text style={styles.emptyText}>No records yet</Text>
            <Text style={styles.emptySubtext}>Tap + to add borrow or lend</Text>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
  },
  summaryContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 16,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  summaryLabel: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
  },
  summaryLabelHint: {
    color: '#6b7280',
    fontSize: 12,
  },
  summaryAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 4,
  },
  form: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 12,
  },
  typeSelector: {
    flexDirection: 'row',
    gap: 12,
  },
  typeButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#1a1a2e',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#374151',
  },
  typeButtonActiveLend: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderColor: '#10b981',
  },
  typeButtonActiveBorrow: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: '#ef4444',
  },
  typeText: {
    color: '#6b7280',
    fontSize: 14,
    fontWeight: '500',
  },
  typeTextActive: {
    color: '#ffffff',
  },
  input: {
    backgroundColor: '#1a1a2e',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#ffffff',
    borderWidth: 1,
    borderColor: '#374151',
  },
  submitButton: {
    backgroundColor: '#6366f1',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  recordCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  recordIcon: {
    marginRight: 12,
  },
  recordInfo: {
    flex: 1,
  },
  recordName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '500',
  },
  recordType: {
    color: '#6b7280',
    fontSize: 12,
    marginTop: 2,
  },
  recordDesc: {
    color: '#9ca3af',
    fontSize: 12,
    marginTop: 4,
  },
  recordAmount: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  amountGreen: {
    color: '#10b981',
  },
  amountRed: {
    color: '#ef4444',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    color: '#9ca3af',
    fontSize: 16,
    marginTop: 12,
  },
  emptySubtext: {
    color: '#6b7280',
    fontSize: 14,
    marginTop: 4,
  },
});
