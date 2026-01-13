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

const INTEREST_TYPES = [
  { id: 'yearly', name: 'Yearly', label: '% p.a.', divisor: 365 },
  { id: 'monthly', name: 'Monthly', label: '% p.m.', divisor: 30 },
  { id: 'daily', name: 'Daily', label: '% p.d.', divisor: 1 },
];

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
  const [interestType, setInterestType] = useState('yearly');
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

  const getAnnualRate = () => {
    const rate = parseFloat(interestRate) || 0;
    const selectedType = INTEREST_TYPES.find(t => t.id === interestType);
    if (interestType === 'monthly') return rate * 12;
    if (interestType === 'daily') return rate * 365;
    return rate;
  };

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
      const annualRate = getAnnualRate();
      await api.createKhata({
        user_id: user!.id,
        person_name: personName.trim(),
        principal_amount: parseFloat(amount),
        interest_rate: annualRate,
        type,
        description: `${interestType}|${interestRate}|${description}`,
      });
      setShowForm(false);
      setPersonName('');
      setAmount('');
      setInterestRate('12');
      setDescription('');
      loadData();
      Alert.alert('Success', 'Khata entry added!');
    } catch (error: any) {
      Alert.alert('Error', 'Failed to add khata');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSettle = async (khataId: string, entry: any) => {
    Alert.alert(
      'Settle Khata',
      `Settle ₹${entry.total_amount.toLocaleString('en-IN')}?\n\nPrincipal: ₹${entry.principal.toLocaleString('en-IN')}\nInterest: ₹${entry.interest_earned.toLocaleString('en-IN')}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Settle',
          onPress: async () => {
            try {
              await api.settleKhata(khataId);
              loadData();
              Alert.alert('Done', 'Khata settled!');
            } catch (error) {
              Alert.alert('Error', 'Failed to settle khata');
            }
          },
        },
      ]
    );
  };

  const renderEntry = ({ item }: { item: any }) => {
    const isGiven = item.type === 'given';
    const color = isGiven ? '#10b981' : '#ef4444';
    
    return (
      <TouchableOpacity
        style={styles.entryCard}
        onPress={() => handleSettle(item.id, item)}
        activeOpacity={0.8}
      >
        <View style={[styles.entryIndicator, { backgroundColor: color }]} />
        
        <View style={styles.entryContent}>
          <View style={styles.entryHeader}>
            <View style={[styles.entryIconBg, { backgroundColor: color + '20' }]}>
              <Ionicons
                name={isGiven ? 'arrow-forward-circle' : 'arrow-back-circle'}
                size={24}
                color={color}
              />
            </View>
            <View style={styles.entryInfo}>
              <Text style={styles.entryName}>{item.person_name}</Text>
              <Text style={styles.entryType}>
                {isGiven ? 'Diya Hua (Given)' : 'Liya Hua (Taken)'}
              </Text>
            </View>
            <View style={styles.entryDays}>
              <Text style={styles.daysNumber}>{item.days_elapsed}</Text>
              <Text style={styles.daysLabel}>days</Text>
            </View>
          </View>
          
          <View style={styles.entryAmounts}>
            <View style={styles.amountBox}>
              <Text style={styles.amountBoxLabel}>Principal</Text>
              <Text style={styles.amountBoxValue}>₹{item.principal.toLocaleString('en-IN')}</Text>
            </View>
            <View style={styles.amountBox}>
              <Text style={styles.amountBoxLabel}>Interest ({item.interest_rate}%)</Text>
              <Text style={[styles.amountBoxValue, { color: '#f59e0b' }]}>+₹{item.interest_earned.toLocaleString('en-IN')}</Text>
            </View>
            <View style={[styles.amountBox, styles.totalBox, { borderColor: color }]}>
              <Text style={styles.amountBoxLabel}>Total</Text>
              <Text style={[styles.totalValue, { color }]}>₹{item.total_amount.toLocaleString('en-IN')}</Text>
            </View>
          </View>
        </View>
        
        <Text style={styles.tapHint}>Tap to settle</Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Ionicons name="book" size={24} color="#f59e0b" />
          <Text style={styles.headerTitle}>Khata</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowForm(!showForm)}>
          <Ionicons name={showForm ? 'close' : 'add'} size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {/* Summary */}
      {summary && (
        <View style={styles.summaryContainer}>
          <View style={[styles.summaryCard, { borderColor: '#10b981' }]}>
            <Ionicons name="arrow-forward" size={20} color="#10b981" />
            <Text style={styles.summaryLabel}>Diya Hua</Text>
            <Text style={[styles.summaryAmount, { color: '#10b981' }]}>
              ₹{summary.total_given_with_interest?.toLocaleString('en-IN') || 0}
            </Text>
            <Text style={styles.summarySubtext}>with interest</Text>
          </View>
          <View style={[styles.summaryCard, { borderColor: '#ef4444' }]}>
            <Ionicons name="arrow-back" size={20} color="#ef4444" />
            <Text style={styles.summaryLabel}>Liya Hua</Text>
            <Text style={[styles.summaryAmount, { color: '#ef4444' }]}>
              ₹{summary.total_taken_with_interest?.toLocaleString('en-IN') || 0}
            </Text>
            <Text style={styles.summarySubtext}>with interest</Text>
          </View>
        </View>
      )}

      {/* Net Position */}
      {summary && (
        <View style={styles.netCard}>
          <Text style={styles.netLabel}>Net Position</Text>
          <Text style={[styles.netAmount, summary.net_position >= 0 ? { color: '#10b981' } : { color: '#ef4444' }]}>
            {summary.net_position >= 0 ? '+' : ''}₹{Math.abs(summary.net_position || 0).toLocaleString('en-IN')}
          </Text>
        </View>
      )}

      {/* Add Form */}
      {showForm && (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView style={styles.formScroll} showsVerticalScrollIndicator={false}>
            <View style={styles.form}>
              <Text style={styles.formTitle}>Add Khata Entry</Text>
              
              <View style={styles.typeSelector}>
                <TouchableOpacity
                  style={[styles.typeButton, type === 'given' && styles.typeButtonGiven]}
                  onPress={() => setType('given')}
                >
                  <Ionicons name="arrow-forward" size={18} color={type === 'given' ? '#10b981' : '#6b7280'} />
                  <Text style={[styles.typeText, type === 'given' && { color: '#10b981' }]}>Diya (Given)</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.typeButton, type === 'taken' && styles.typeButtonTaken]}
                  onPress={() => setType('taken')}
                >
                  <Ionicons name="arrow-back" size={18} color={type === 'taken' ? '#ef4444' : '#6b7280'} />
                  <Text style={[styles.typeText, type === 'taken' && { color: '#ef4444' }]}>Liya (Taken)</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.inputLabel}>Person's Name</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter name"
                placeholderTextColor="#6b7280"
                value={personName}
                onChangeText={setPersonName}
              />

              <Text style={styles.inputLabel}>Principal Amount</Text>
              <View style={styles.amountInputRow}>
                <Text style={styles.currencySymbol}>₹</Text>
                <TextInput
                  style={styles.amountInput}
                  placeholder="10,000"
                  placeholderTextColor="#6b7280"
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="numeric"
                />
              </View>

              <Text style={styles.inputLabel}>Interest Rate</Text>
              <View style={styles.interestRow}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="12"
                  placeholderTextColor="#6b7280"
                  value={interestRate}
                  onChangeText={setInterestRate}
                  keyboardType="numeric"
                />
                <View style={styles.interestTypeRow}>
                  {INTEREST_TYPES.map((t) => (
                    <TouchableOpacity
                      key={t.id}
                      style={[styles.interestTypeBtn, interestType === t.id && styles.interestTypeBtnActive]}
                      onPress={() => setInterestType(t.id)}
                    >
                      <Text style={[styles.interestTypeText, interestType === t.id && styles.interestTypeTextActive]}>
                        {t.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <Text style={styles.inputLabel}>Note (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="Reason for loan..."
                placeholderTextColor="#6b7280"
                value={description}
                onChangeText={setDescription}
              />

              <TouchableOpacity
                style={[styles.submitButton, type === 'given' ? { backgroundColor: '#10b981' } : { backgroundColor: '#ef4444' }, isLoading && styles.submitButtonDisabled]}
                onPress={handleSubmit}
                disabled={isLoading}
              >
                <Ionicons name="add-circle" size={20} color="#ffffff" />
                <Text style={styles.submitButtonText}>{isLoading ? 'Adding...' : 'Add Entry'}</Text>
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
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconBg}>
              <Ionicons name="book-outline" size={48} color="#f59e0b" />
            </View>
            <Text style={styles.emptyTitle}>No Khata Entries</Text>
            <Text style={styles.emptySubtext}>Track your loans with automatic interest calculation</Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => setShowForm(true)}>
              <Ionicons name="add" size={20} color="#ffffff" />
              <Text style={styles.emptyBtnText}>Add First Entry</Text>
            </TouchableOpacity>
          </View>
        }
      />

      {/* Branding */}
      <View style={styles.branding}>
        <Text style={styles.brandingText}>AD Group Products (Namit)</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a0f' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#1a1a2e' },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#1a1a2e', alignItems: 'center', justifyContent: 'center' },
  headerCenter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#ffffff' },
  addBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f59e0b', alignItems: 'center', justifyContent: 'center' },
  summaryContainer: { flexDirection: 'row', paddingHorizontal: 16, paddingTop: 16, gap: 12 },
  summaryCard: { flex: 1, backgroundColor: '#1a1a2e', borderRadius: 12, padding: 12, alignItems: 'center', borderWidth: 1 },
  summaryLabel: { color: '#9ca3af', fontSize: 12, marginTop: 4 },
  summaryAmount: { fontSize: 18, fontWeight: '700', marginTop: 2 },
  summarySubtext: { color: '#6b7280', fontSize: 10 },
  netCard: { marginHorizontal: 16, marginTop: 12, backgroundColor: '#1a1a2e', borderRadius: 12, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: '#6366f1' },
  netLabel: { color: '#9ca3af', fontSize: 14 },
  netAmount: { fontSize: 24, fontWeight: '700' },
  formScroll: { maxHeight: 380 },
  form: { padding: 16 },
  formTitle: { fontSize: 18, fontWeight: '700', color: '#ffffff', marginBottom: 16, textAlign: 'center' },
  typeSelector: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  typeButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 12, borderRadius: 10, backgroundColor: '#1a1a2e', borderWidth: 1, borderColor: '#374151' },
  typeButtonGiven: { backgroundColor: 'rgba(16, 185, 129, 0.1)', borderColor: '#10b981' },
  typeButtonTaken: { backgroundColor: 'rgba(239, 68, 68, 0.1)', borderColor: '#ef4444' },
  typeText: { color: '#6b7280', fontSize: 14, fontWeight: '500' },
  inputLabel: { color: '#9ca3af', fontSize: 12, marginBottom: 6, marginTop: 12 },
  input: { backgroundColor: '#1a1a2e', borderRadius: 10, padding: 12, fontSize: 15, color: '#ffffff', borderWidth: 1, borderColor: '#374151' },
  amountInputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1a1a2e', borderRadius: 10, borderWidth: 1, borderColor: '#374151' },
  currencySymbol: { fontSize: 18, color: '#6b7280', paddingLeft: 12 },
  amountInput: { flex: 1, padding: 12, fontSize: 16, color: '#ffffff' },
  interestRow: { gap: 8 },
  interestTypeRow: { flexDirection: 'row', gap: 6, marginTop: 8 },
  interestTypeBtn: { flex: 1, padding: 10, borderRadius: 8, backgroundColor: '#1a1a2e', alignItems: 'center', borderWidth: 1, borderColor: '#374151' },
  interestTypeBtnActive: { backgroundColor: '#f59e0b', borderColor: '#f59e0b' },
  interestTypeText: { color: '#6b7280', fontSize: 12, fontWeight: '500' },
  interestTypeTextActive: { color: '#000000' },
  submitButton: { flexDirection: 'row', padding: 14, borderRadius: 10, alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 20 },
  submitButtonDisabled: { opacity: 0.6 },
  submitButtonText: { color: '#ffffff', fontSize: 15, fontWeight: '600' },
  listContent: { padding: 16, paddingBottom: 60 },
  entryCard: { backgroundColor: '#1a1a2e', borderRadius: 14, marginBottom: 12, overflow: 'hidden' },
  entryIndicator: { height: 4 },
  entryContent: { padding: 14 },
  entryHeader: { flexDirection: 'row', alignItems: 'center' },
  entryIconBg: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  entryInfo: { flex: 1, marginLeft: 12 },
  entryName: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
  entryType: { color: '#6b7280', fontSize: 12, marginTop: 2 },
  entryDays: { alignItems: 'center', backgroundColor: '#0a0a0f', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  daysNumber: { color: '#f59e0b', fontSize: 18, fontWeight: '700' },
  daysLabel: { color: '#6b7280', fontSize: 10 },
  entryAmounts: { flexDirection: 'row', marginTop: 12, gap: 8 },
  amountBox: { flex: 1, backgroundColor: '#0a0a0f', borderRadius: 8, padding: 10, alignItems: 'center' },
  amountBoxLabel: { color: '#6b7280', fontSize: 10 },
  amountBoxValue: { color: '#e5e7eb', fontSize: 14, fontWeight: '600', marginTop: 2 },
  totalBox: { borderWidth: 1 },
  totalValue: { fontSize: 16, fontWeight: '700', marginTop: 2 },
  tapHint: { color: '#4b5563', fontSize: 10, textAlign: 'center', paddingBottom: 8 },
  emptyContainer: { alignItems: 'center', paddingVertical: 60 },
  emptyIconBg: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#1a1a2e', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  emptyTitle: { color: '#ffffff', fontSize: 20, fontWeight: '700' },
  emptySubtext: { color: '#6b7280', fontSize: 14, marginTop: 8, textAlign: 'center', paddingHorizontal: 40 },
  emptyBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#f59e0b', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 10, marginTop: 20 },
  emptyBtnText: { color: '#000000', fontWeight: '600' },
  branding: { padding: 12, alignItems: 'center', borderTopWidth: 1, borderTopColor: '#1a1a2e' },
  brandingText: { color: '#4b5563', fontSize: 11 },
});
