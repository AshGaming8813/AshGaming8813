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
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../src/context/AuthContext';
import { api } from '../src/services/api';

export default function SplitExpense() {
  const router = useRouter();
  const { user } = useAuth();
  const [expenses, setExpenses] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [participants, setParticipants] = useState<any[]>([{ name: '', phone: '', amount: 0 }]);
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [summary, setSummary] = useState({ to_collect: 0, to_pay: 0 });

  const loadData = async () => {
    if (!user) return;
    try {
      const data = await api.getSplitExpenses(user.id);
      setExpenses(data.expenses || []);
      setSummary({ to_collect: data.to_collect || 0, to_pay: data.to_pay || 0 });
    } catch (error) {
      console.error('Error loading split expenses:', error);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const addParticipant = () => {
    setParticipants([...participants, { name: '', phone: '', amount: 0 }]);
  };

  const updateParticipant = (index: number, field: string, value: string) => {
    const updated = [...participants];
    updated[index][field] = field === 'amount' ? parseFloat(value) || 0 : value;
    setParticipants(updated);
  };

  const removeParticipant = (index: number) => {
    if (participants.length > 1) {
      setParticipants(participants.filter((_, i) => i !== index));
    }
  };

  const splitEqually = () => {
    const total = parseFloat(totalAmount) || 0;
    const perPerson = total / (participants.length + 1); // +1 for self
    const updated = participants.map(p => ({ ...p, amount: Math.round(perPerson) }));
    setParticipants(updated);
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      Alert.alert('Error', 'Please enter expense title');
      return;
    }
    if (!totalAmount || parseFloat(totalAmount) <= 0) {
      Alert.alert('Error', 'Please enter total amount');
      return;
    }

    const validParticipants = participants.filter(p => p.name.trim());
    if (validParticipants.length === 0) {
      Alert.alert('Error', 'Add at least one participant');
      return;
    }

    setIsLoading(true);
    try {
      await api.createSplitExpense({
        user_id: user!.id,
        title: title.trim(),
        total_amount: parseFloat(totalAmount),
        participants: validParticipants,
        description,
      });
      setShowForm(false);
      setTitle('');
      setTotalAmount('');
      setParticipants([{ name: '', phone: '', amount: 0 }]);
      setDescription('');
      loadData();
    } catch (error: any) {
      Alert.alert('Error', 'Failed to create split expense');
    } finally {
      setIsLoading(false);
    }
  };

  const sendReminder = (participant: any, expense: any) => {
    const message = `Hi ${participant.name}! Reminder for "${expense.title}" - You owe ₹${participant.amount}. Please pay soon!`;
    const phone = participant.phone?.replace(/\D/g, '');
    
    if (phone) {
      Linking.openURL(`sms:${phone}?body=${encodeURIComponent(message)}`);
    } else {
      Alert.alert('Send Reminder', message, [
        { text: 'Copy', onPress: () => {} },
        { text: 'OK' }
      ]);
    }
  };

  const markPaid = async (expenseId: string, participantName: string) => {
    try {
      await api.markParticipantPaid(expenseId, participantName);
      loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to mark as paid');
    }
  };

  const renderExpense = ({ item }: { item: any }) => (
    <View style={styles.expenseCard}>
      <View style={styles.expenseHeader}>
        <Text style={styles.expenseTitle}>{item.title}</Text>
        <Text style={styles.expenseTotal}>₹{item.total_amount?.toLocaleString('en-IN')}</Text>
      </View>
      
      <View style={styles.participantsList}>
        {item.participants?.map((p: any, idx: number) => (
          <View key={idx} style={styles.participantRow}>
            <View style={styles.participantInfo}>
              <Ionicons 
                name={p.paid ? 'checkmark-circle' : 'person-circle'} 
                size={24} 
                color={p.paid ? '#10b981' : '#6b7280'} 
              />
              <Text style={[styles.participantName, p.paid && styles.paidText]}>{p.name}</Text>
            </View>
            <Text style={[styles.participantAmount, p.paid && styles.paidText]}>₹{p.amount}</Text>
            {!p.paid && (
              <View style={styles.participantActions}>
                <TouchableOpacity onPress={() => sendReminder(p, item)}>
                  <Ionicons name="chatbubble-outline" size={20} color="#6366f1" />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => markPaid(item.id, p.name)}>
                  <Ionicons name="checkmark-circle-outline" size={20} color="#10b981" />
                </TouchableOpacity>
              </View>
            )}
          </View>
        ))}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Split Expense</Text>
        <TouchableOpacity onPress={() => setShowForm(!showForm)}>
          <Ionicons name={showForm ? 'close-circle' : 'add-circle'} size={28} color="#6366f1" />
        </TouchableOpacity>
      </View>

      {/* Summary */}
      <View style={styles.summaryContainer}>
        <View style={styles.summaryCard}>
          <Ionicons name="arrow-down" size={20} color="#10b981" />
          <Text style={styles.summaryLabel}>To Collect</Text>
          <Text style={[styles.summaryAmount, { color: '#10b981' }]}>₹{summary.to_collect}</Text>
        </View>
        <View style={styles.summaryCard}>
          <Ionicons name="arrow-up" size={20} color="#ef4444" />
          <Text style={styles.summaryLabel}>To Pay</Text>
          <Text style={[styles.summaryAmount, { color: '#ef4444' }]}>₹{summary.to_pay}</Text>
        </View>
      </View>

      {/* Add Form */}
      {showForm && (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView style={styles.formScroll}>
            <View style={styles.form}>
              <TextInput
                style={styles.input}
                placeholder="Expense Title (e.g., Dinner, Trip)"
                placeholderTextColor="#6b7280"
                value={title}
                onChangeText={setTitle}
              />
              
              <View style={styles.row}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Total Amount"
                  placeholderTextColor="#6b7280"
                  value={totalAmount}
                  onChangeText={setTotalAmount}
                  keyboardType="numeric"
                />
                <TouchableOpacity style={styles.splitButton} onPress={splitEqually}>
                  <Text style={styles.splitButtonText}>Split Equal</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.sectionLabel}>Participants</Text>
              {participants.map((p, index) => (
                <View key={index} style={styles.participantInput}>
                  <TextInput
                    style={[styles.input, { flex: 2 }]}
                    placeholder="Name"
                    placeholderTextColor="#6b7280"
                    value={p.name}
                    onChangeText={(v) => updateParticipant(index, 'name', v)}
                  />
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    placeholder="Phone"
                    placeholderTextColor="#6b7280"
                    value={p.phone}
                    onChangeText={(v) => updateParticipant(index, 'phone', v)}
                    keyboardType="phone-pad"
                  />
                  <TextInput
                    style={[styles.input, { width: 80 }]}
                    placeholder="₹"
                    placeholderTextColor="#6b7280"
                    value={p.amount ? p.amount.toString() : ''}
                    onChangeText={(v) => updateParticipant(index, 'amount', v)}
                    keyboardType="numeric"
                  />
                  <TouchableOpacity onPress={() => removeParticipant(index)}>
                    <Ionicons name="close-circle" size={24} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              ))}
              
              <TouchableOpacity style={styles.addParticipantBtn} onPress={addParticipant}>
                <Ionicons name="add" size={20} color="#6366f1" />
                <Text style={styles.addParticipantText}>Add Participant</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
                onPress={handleSubmit}
                disabled={isLoading}
              >
                <Text style={styles.submitButtonText}>
                  {isLoading ? 'Creating...' : 'Create Split'}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      <FlatList
        data={expenses}
        renderItem={renderExpense}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="people-outline" size={48} color="#374151" />
            <Text style={styles.emptyText}>No split expenses</Text>
            <Text style={styles.emptySubtext}>Split bills with friends easily</Text>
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
  summaryContainer: { flexDirection: 'row', paddingHorizontal: 20, gap: 12, marginBottom: 16 },
  summaryCard: { flex: 1, backgroundColor: '#1a1a2e', borderRadius: 12, padding: 14, alignItems: 'center' },
  summaryLabel: { color: '#9ca3af', fontSize: 12, marginTop: 4 },
  summaryAmount: { fontSize: 20, fontWeight: 'bold', marginTop: 4 },
  formScroll: { maxHeight: 400 },
  form: { paddingHorizontal: 20, paddingBottom: 16, gap: 10 },
  input: { backgroundColor: '#1a1a2e', borderRadius: 8, padding: 12, fontSize: 14, color: '#ffffff', borderWidth: 1, borderColor: '#374151' },
  row: { flexDirection: 'row', gap: 8 },
  splitButton: { backgroundColor: '#6366f1', paddingHorizontal: 16, borderRadius: 8, justifyContent: 'center' },
  splitButtonText: { color: '#ffffff', fontWeight: '500' },
  sectionLabel: { color: '#9ca3af', fontSize: 14, marginTop: 8 },
  participantInput: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  addParticipantBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, padding: 10 },
  addParticipantText: { color: '#6366f1', fontSize: 14 },
  submitButton: { backgroundColor: '#6366f1', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  submitButtonDisabled: { opacity: 0.6 },
  submitButtonText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
  listContent: { paddingHorizontal: 20, paddingBottom: 20 },
  expenseCard: { backgroundColor: '#1a1a2e', borderRadius: 12, padding: 16, marginBottom: 12 },
  expenseHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, borderBottomWidth: 1, borderBottomColor: '#374151', paddingBottom: 12 },
  expenseTitle: { color: '#ffffff', fontSize: 18, fontWeight: '600' },
  expenseTotal: { color: '#6366f1', fontSize: 18, fontWeight: 'bold' },
  participantsList: { gap: 8 },
  participantRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  participantInfo: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  participantName: { color: '#e5e7eb', fontSize: 14 },
  participantAmount: { color: '#f59e0b', fontSize: 14, fontWeight: '600', width: 60 },
  participantActions: { flexDirection: 'row', gap: 12 },
  paidText: { textDecorationLine: 'line-through', color: '#6b7280' },
  emptyContainer: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { color: '#9ca3af', fontSize: 16, marginTop: 12 },
  emptySubtext: { color: '#6b7280', fontSize: 14, marginTop: 4 },
});
