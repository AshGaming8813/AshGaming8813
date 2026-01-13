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

export default function Loans() {
  const router = useRouter();
  const { user } = useAuth();
  const [loans, setLoans] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [showForm, setShowForm] = useState(false);
  const [lenderName, setLenderName] = useState('');
  const [principal, setPrincipal] = useState('');
  const [interestRate, setInterestRate] = useState('');
  const [tenure, setTenure] = useState('');
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const loadData = async () => {
    if (!user) return;
    try {
      const data = await api.getLoans(user.id);
      setLoans(data.loans || []);
      setSummary(data.summary);
    } catch (error) {
      console.error('Error loading loans:', error);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const handleSubmit = async () => {
    if (!lenderName.trim()) {
      Alert.alert('Error', 'Please enter lender name');
      return;
    }
    if (!principal || parseFloat(principal) <= 0) {
      Alert.alert('Error', 'Please enter principal amount');
      return;
    }
    if (!tenure || parseInt(tenure) <= 0) {
      Alert.alert('Error', 'Please enter tenure in months');
      return;
    }

    setIsLoading(true);
    try {
      await api.createLoan({
        user_id: user!.id,
        lender_name: lenderName.trim(),
        principal_amount: parseFloat(principal),
        interest_rate: parseFloat(interestRate) || 0,
        tenure_months: parseInt(tenure),
        description,
      });
      setShowForm(false);
      setLenderName('');
      setPrincipal('');
      setInterestRate('');
      setTenure('');
      setDescription('');
      loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to add loan');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePayEmi = async (loanId: string) => {
    try {
      const result = await api.payLoanEmi(loanId);
      if (result.completed) {
        Alert.alert('Congratulations!', 'Loan fully paid!');
      } else {
        Alert.alert('EMI Paid', `${result.remaining_emis} EMIs remaining`);
      }
      loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to record EMI payment');
    }
  };

  const handleDelete = async (loanId: string) => {
    Alert.alert('Delete Loan', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.deleteLoan(loanId);
            loadData();
          } catch (error) {
            Alert.alert('Error', 'Failed to delete');
          }
        },
      },
    ]);
  };

  const renderLoan = ({ item }: { item: any }) => {
    const paidProgress = (item.paid_emis / item.tenure_months) * 100;
    
    return (
      <View style={styles.loanCard}>
        <View style={styles.loanHeader}>
          <Ionicons name="business" size={24} color="#ef4444" />
          <View style={styles.loanInfo}>
            <Text style={styles.lenderName}>{item.lender_name}</Text>
            {item.description && <Text style={styles.loanDesc}>{item.description}</Text>}
          </View>
          <TouchableOpacity onPress={() => handleDelete(item.id)}>
            <Ionicons name="trash-outline" size={20} color="#ef4444" />
          </TouchableOpacity>
        </View>
        
        <View style={styles.loanDetails}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Principal</Text>
            <Text style={styles.detailValue}>₹{item.principal_amount?.toLocaleString('en-IN')}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Interest Rate</Text>
            <Text style={styles.detailValue}>{item.interest_rate}% p.a.</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>EMI Amount</Text>
            <Text style={[styles.detailValue, { color: '#f59e0b' }]}>₹{item.emi_amount?.toLocaleString('en-IN')}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Total Payable</Text>
            <Text style={[styles.detailValue, { color: '#ef4444' }]}>₹{item.total_payable?.toLocaleString('en-IN')}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Total Interest</Text>
            <Text style={styles.detailValue}>₹{item.total_interest?.toLocaleString('en-IN')}</Text>
          </View>
        </View>
        
        <View style={styles.progressSection}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>Payment Progress</Text>
            <Text style={styles.progressText}>{item.paid_emis}/{item.tenure_months} EMIs</Text>
          </View>
          <View style={styles.progressContainer}>
            <View style={[styles.progressBar, { width: `${paidProgress}%` }]} />
          </View>
          <Text style={styles.remainingText}>₹{item.remaining_amount?.toLocaleString('en-IN')} remaining</Text>
        </View>
        
        <TouchableOpacity style={styles.payEmiBtn} onPress={() => handlePayEmi(item.id)}>
          <Ionicons name="checkmark-circle" size={20} color="#ffffff" />
          <Text style={styles.payEmiBtnText}>Pay EMI</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Loan Details</Text>
        <TouchableOpacity onPress={() => setShowForm(!showForm)}>
          <Ionicons name={showForm ? 'close-circle' : 'add-circle'} size={28} color="#6366f1" />
        </TouchableOpacity>
      </View>

      {/* Summary */}
      {summary && loans.length > 0 && (
        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Active Loans</Text>
            <Text style={styles.summaryValue}>{summary.active_loans}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Principal</Text>
            <Text style={styles.summaryValue}>₹{summary.total_principal?.toLocaleString('en-IN')}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Monthly EMI</Text>
            <Text style={[styles.summaryValue, { color: '#ef4444' }]}>₹{summary.monthly_emi?.toLocaleString('en-IN')}</Text>
          </View>
        </View>
      )}

      {/* Add Form */}
      {showForm && (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView style={styles.formScroll}>
            <View style={styles.form}>
              <TextInput
                style={styles.input}
                placeholder="Lender Name (Bank, Person)"
                placeholderTextColor="#6b7280"
                value={lenderName}
                onChangeText={setLenderName}
              />
              
              <TextInput
                style={styles.input}
                placeholder="Principal Amount"
                placeholderTextColor="#6b7280"
                value={principal}
                onChangeText={setPrincipal}
                keyboardType="numeric"
              />
              
              <View style={styles.row}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Interest % p.a."
                  placeholderTextColor="#6b7280"
                  value={interestRate}
                  onChangeText={setInterestRate}
                  keyboardType="numeric"
                />
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Tenure (months)"
                  placeholderTextColor="#6b7280"
                  value={tenure}
                  onChangeText={setTenure}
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
                <Text style={styles.submitButtonText}>{isLoading ? 'Adding...' : 'Add Loan'}</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      <FlatList
        data={loans}
        renderItem={renderLoan}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="business-outline" size={48} color="#374151" />
            <Text style={styles.emptyText}>No loans tracked</Text>
            <Text style={styles.emptySubtext}>Track your loans and EMI payments</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a0f' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20 },
  headerTitle: { fontSize: 20, fontWeight: '600', color: '#ffffff' },
  summaryCard: { marginHorizontal: 20, backgroundColor: '#1a1a2e', borderRadius: 12, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#ef4444' },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  summaryLabel: { color: '#9ca3af', fontSize: 14 },
  summaryValue: { color: '#ffffff', fontSize: 14, fontWeight: '600' },
  formScroll: { maxHeight: 300 },
  form: { paddingHorizontal: 20, paddingBottom: 16, gap: 10 },
  input: { backgroundColor: '#1a1a2e', borderRadius: 8, padding: 12, fontSize: 14, color: '#ffffff', borderWidth: 1, borderColor: '#374151' },
  row: { flexDirection: 'row', gap: 10 },
  submitButton: { backgroundColor: '#6366f1', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  submitButtonDisabled: { opacity: 0.6 },
  submitButtonText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
  listContent: { paddingHorizontal: 20, paddingBottom: 20 },
  loanCard: { backgroundColor: '#1a1a2e', borderRadius: 12, padding: 16, marginBottom: 12 },
  loanHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 12 },
  loanInfo: { flex: 1 },
  lenderName: { color: '#ffffff', fontSize: 18, fontWeight: '600' },
  loanDesc: { color: '#9ca3af', fontSize: 13, marginTop: 2 },
  loanDetails: { backgroundColor: '#0a0a0f', borderRadius: 8, padding: 12, marginBottom: 12 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  detailLabel: { color: '#6b7280', fontSize: 13 },
  detailValue: { color: '#e5e7eb', fontSize: 13, fontWeight: '500' },
  progressSection: { marginBottom: 12 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  progressLabel: { color: '#9ca3af', fontSize: 13 },
  progressText: { color: '#10b981', fontSize: 13, fontWeight: '500' },
  progressContainer: { height: 6, backgroundColor: '#374151', borderRadius: 3, overflow: 'hidden' },
  progressBar: { height: '100%', backgroundColor: '#10b981', borderRadius: 3 },
  remainingText: { color: '#f59e0b', fontSize: 12, marginTop: 6, textAlign: 'right' },
  payEmiBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#10b981', padding: 12, borderRadius: 8 },
  payEmiBtnText: { color: '#ffffff', fontSize: 14, fontWeight: '600' },
  emptyContainer: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { color: '#9ca3af', fontSize: 16, marginTop: 12 },
  emptySubtext: { color: '#6b7280', fontSize: 14, marginTop: 4 },
});
