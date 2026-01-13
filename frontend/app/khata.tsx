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
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../src/context/AuthContext';
import { api } from '../src/services/api';
import { format } from 'date-fns';

export default function Khata() {
  const router = useRouter();
  const { user } = useAuth();
  const [entries, setEntries] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [showForm, setShowForm] = useState(false);
  const [type, setType] = useState<'given' | 'taken'>('given');
  const [personName, setPersonName] = useState('');
  const [amount, setAmount] = useState('');
  const [interestRate, setInterestRate] = useState('12');
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const loadData = async () => {
    if (!user) return;
    try {
      const data = await api.getKhata(user.id);
      setEntries(data.entries || []);
      setSummary(data.summary);
    } catch (error) {
      console.error('Error loading khata:', error);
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
      await api.createKhata({
        user_id: user!.id,
        person_name: personName.trim(),
        principal_amount: parseFloat(amount),
        interest_rate: parseFloat(interestRate) || 0,
        type,
        description,
      });
      setShowForm(false);
      setPersonName('');
      setAmount('');
      setInterestRate('12');
      setDescription('');
      loadData();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to add khata');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSettle = async (khataId: string, entry: any) => {
    Alert.alert(
      'Settle Khata',
      `Settle ₹${entry.total_amount.toLocaleString('en-IN')} (Principal: ₹${entry.principal.toLocaleString('en-IN')} + Interest: ₹${entry.interest_earned.toLocaleString('en-IN')})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Settle',
          onPress: async () => {
            try {
              await api.settleKhata(khataId);
              loadData();
            } catch (error) {
              Alert.alert('Error', 'Failed to settle khata');
            }
          },
        },
      ]
    );
  };

  const renderEntry = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.entryCard}
      onPress={() => handleSettle(item.id, item)}
    >
      <View style={styles.entryHeader}>
        <View style={styles.entryIcon}>
          <Ionicons
            name={item.type === 'given' ? 'arrow-forward-circle' : 'arrow-back-circle'}
            size={28}
            color={item.type === 'given' ? '#10b981' : '#ef4444'}
          />
        </View>
        <View style={styles.entryInfo}>
          <Text style={styles.entryName}>{item.person_name}</Text>
          <Text style={styles.entryType}>
            {item.type === 'given' ? 'Diya hua (Given)' : 'Liya hua (Taken)'}
          </Text>
          <Text style={styles.entryMeta}>
            {item.days_elapsed} days • {item.interest_rate}% p.a.
          </Text>
        </View>
      </View>
      
      <View style={styles.entryAmounts}>
        <View style={styles.amountRow}>
          <Text style={styles.amountLabel}>Principal:</Text>
          <Text style={styles.amountValue}>₹{item.principal.toLocaleString('en-IN')}</Text>
        </View>
        <View style={styles.amountRow}>
          <Text style={styles.amountLabel}>Interest:</Text>
          <Text style={[styles.amountValue, { color: '#f59e0b' }]}>+₹{item.interest_earned.toLocaleString('en-IN')}</Text>
        </View>
        <View style={[styles.amountRow, styles.totalRow]}>
          <Text style={styles.totalLabel}>Total:</Text>
          <Text style={[styles.totalValue, item.type === 'given' ? { color: '#10b981' } : { color: '#ef4444' }]}>
            ₹{item.total_amount.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>
      
      <Text style={styles.tapHint}>Tap to settle</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.title}>Khata</Text>
        <TouchableOpacity onPress={() => setShowForm(!showForm)}>
          <Ionicons name={showForm ? 'close-circle' : 'add-circle'} size={28} color="#6366f1" />
        </TouchableOpacity>
      </View>

      {/* Summary */}
      {summary && (
        <View style={styles.summaryContainer}>
          <View style={styles.summaryCard}>
            <Ionicons name="arrow-forward" size={20} color="#10b981" />
            <Text style={styles.summaryLabel}>Diya Hua</Text>
            <Text style={styles.summarySubLabel}>Given with interest</Text>
            <Text style={[styles.summaryAmount, { color: '#10b981' }]}>
              ₹{summary.total_given_with_interest?.toLocaleString('en-IN') || 0}
            </Text>
          </View>
          <View style={styles.summaryCard}>
            <Ionicons name="arrow-back" size={20} color="#ef4444" />
            <Text style={styles.summaryLabel}>Liya Hua</Text>
            <Text style={styles.summarySubLabel}>Taken with interest</Text>
            <Text style={[styles.summaryAmount, { color: '#ef4444' }]}>
              ₹{summary.total_taken_with_interest?.toLocaleString('en-IN') || 0}
            </Text>
          </View>
        </View>
      )}

      {/* Net Position */}
      {summary && (
        <View style={styles.netCard}>
          <Text style={styles.netLabel}>Net Position</Text>
          <Text style={[styles.netAmount, summary.net_position >= 0 ? { color: '#10b981' } : { color: '#ef4444' }]}>
            {summary.net_position >= 0 ? '+' : ''}₹{summary.net_position?.toLocaleString('en-IN') || 0}
          </Text>
        </View>
      )}

      {/* Add Form */}
      {showForm && (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView style={styles.formScroll}>
            <View style={styles.form}>
              <View style={styles.typeSelector}>
                <TouchableOpacity
                  style={[styles.typeButton, type === 'given' && styles.typeButtonActiveGiven]}
                  onPress={() => setType('given')}
                >
                  <Ionicons name="arrow-forward" size={18} color={type === 'given' ? '#10b981' : '#6b7280'} />
                  <Text style={[styles.typeText, type === 'given' && styles.typeTextActiveGiven]}>Diya (Given)</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.typeButton, type === 'taken' && styles.typeButtonActiveTaken]}
                  onPress={() => setType('taken')}
                >
                  <Ionicons name="arrow-back" size={18} color={type === 'taken' ? '#ef4444' : '#6b7280'} />
                  <Text style={[styles.typeText, type === 'taken' && styles.typeTextActiveTaken]}>Liya (Taken)</Text>
                </TouchableOpacity>
              </View>

              <TextInput
                style={styles.input}
                placeholder="Person's name"
                placeholderTextColor="#6b7280"
                value={personName}
                onChangeText={setPersonName}
              />

              <View style={styles.row}>
                <TextInput
                  style={[styles.input, { flex: 2 }]}
                  placeholder="Amount (₹)"
                  placeholderTextColor="#6b7280"
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="numeric"
                />
                <TextInput
                  style={[styles.input, { flex: 1, marginLeft: 8 }]}
                  placeholder="Interest %"
                  placeholderTextColor="#6b7280"
                  value={interestRate}
                  onChangeText={setInterestRate}
                  keyboardType="numeric"
                />
              </View>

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
                  {isLoading ? 'Adding...' : 'Add Khata Entry'}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      {/* Entries List */}
      <FlatList
        data={entries}
        renderItem={renderEntry}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="book-outline" size={48} color="#374151" />
            <Text style={styles.emptyText}>No khata entries</Text>
            <Text style={styles.emptySubtext}>Add entries to track loans with interest</Text>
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
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  summaryContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 12,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  summaryLabel: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 6,
  },
  summarySubLabel: {
    color: '#6b7280',
    fontSize: 10,
  },
  summaryAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 4,
  },
  netCard: {
    marginHorizontal: 20,
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#6366f1',
  },
  netLabel: {
    color: '#9ca3af',
    fontSize: 14,
  },
  netAmount: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  formScroll: {
    maxHeight: 300,
  },
  form: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 10,
  },
  typeSelector: {
    flexDirection: 'row',
    gap: 10,
  },
  typeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#1a1a2e',
    borderWidth: 1,
    borderColor: '#374151',
  },
  typeButtonActiveGiven: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderColor: '#10b981',
  },
  typeButtonActiveTaken: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: '#ef4444',
  },
  typeText: {
    color: '#6b7280',
    fontSize: 14,
    fontWeight: '500',
  },
  typeTextActiveGiven: {
    color: '#10b981',
  },
  typeTextActiveTaken: {
    color: '#ef4444',
  },
  row: {
    flexDirection: 'row',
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
    marginTop: 4,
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
  entryCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  entryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  entryIcon: {
    marginRight: 12,
  },
  entryInfo: {
    flex: 1,
  },
  entryName: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  entryType: {
    color: '#9ca3af',
    fontSize: 12,
    marginTop: 2,
  },
  entryMeta: {
    color: '#6b7280',
    fontSize: 11,
    marginTop: 2,
  },
  entryAmounts: {
    backgroundColor: '#0a0a0f',
    borderRadius: 8,
    padding: 12,
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  amountLabel: {
    color: '#6b7280',
    fontSize: 14,
  },
  amountValue: {
    color: '#e5e7eb',
    fontSize: 14,
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: '#374151',
    paddingTop: 8,
    marginTop: 4,
  },
  totalLabel: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  tapHint: {
    color: '#6b7280',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 8,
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
