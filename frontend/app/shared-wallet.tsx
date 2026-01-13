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

export default function SharedWallet() {
  const router = useRouter();
  const { user } = useAuth();
  const [wallets, setWallets] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [members, setMembers] = useState<any[]>([{ name: '', phone: '', contribution: 0 }]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedWallet, setSelectedWallet] = useState<any>(null);
  const [contributeAmount, setContributeAmount] = useState('');
  const [contributeMember, setContributeMember] = useState('');

  const loadData = async () => {
    if (!user) return;
    try {
      const data = await api.getSharedWallets(user.id);
      setWallets(data.wallets || []);
    } catch (error) {
      console.error('Error loading wallets:', error);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const addMember = () => {
    setMembers([...members, { name: '', phone: '', contribution: 0 }]);
  };

  const updateMember = (index: number, field: string, value: string) => {
    const updated = [...members];
    updated[index][field] = value;
    setMembers(updated);
  };

  const removeMember = (index: number) => {
    if (members.length > 1) {
      setMembers(members.filter((_, i) => i !== index));
    }
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter wallet name');
      return;
    }

    const validMembers = members.filter(m => m.name.trim());
    if (validMembers.length === 0) {
      Alert.alert('Error', 'Add at least one member');
      return;
    }

    setIsLoading(true);
    try {
      await api.createSharedWallet({
        user_id: user!.id,
        name: name.trim(),
        members: validMembers.map(m => ({ ...m, contribution: 0 })),
        target_amount: parseFloat(targetAmount) || 0,
      });
      setShowForm(false);
      setName('');
      setTargetAmount('');
      setMembers([{ name: '', phone: '', contribution: 0 }]);
      loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to create wallet');
    } finally {
      setIsLoading(false);
    }
  };

  const handleContribute = async () => {
    if (!selectedWallet || !contributeMember || !contributeAmount) {
      Alert.alert('Error', 'Select member and enter amount');
      return;
    }
    try {
      await api.contributeToWallet(selectedWallet.id, contributeMember, parseFloat(contributeAmount));
      setSelectedWallet(null);
      setContributeMember('');
      setContributeAmount('');
      loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to add contribution');
    }
  };

  const renderWallet = ({ item }: { item: any }) => {
    const progress = item.target_amount > 0 ? (item.current_amount / item.target_amount) * 100 : 0;
    
    return (
      <TouchableOpacity 
        style={styles.walletCard}
        onPress={() => setSelectedWallet(item)}
      >
        <View style={styles.walletHeader}>
          <Ionicons name="wallet" size={24} color="#8b5cf6" />
          <Text style={styles.walletName}>{item.name}</Text>
        </View>
        
        <View style={styles.walletAmount}>
          <Text style={styles.currentAmount}>₹{item.current_amount?.toLocaleString('en-IN') || 0}</Text>
          {item.target_amount > 0 && (
            <Text style={styles.targetAmount}>/ ₹{item.target_amount?.toLocaleString('en-IN')}</Text>
          )}
        </View>
        
        {item.target_amount > 0 && (
          <View style={styles.progressContainer}>
            <View style={[styles.progressBar, { width: `${Math.min(progress, 100)}%` }]} />
          </View>
        )}
        
        <View style={styles.membersList}>
          {item.members?.map((m: any, idx: number) => (
            <View key={idx} style={styles.memberRow}>
              <Text style={styles.memberName}>{m.name}</Text>
              <Text style={styles.memberContribution}>₹{m.contribution || 0}</Text>
            </View>
          ))}
        </View>
        
        <Text style={styles.tapHint}>Tap to add contribution</Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Shared Wallet</Text>
        <TouchableOpacity onPress={() => setShowForm(!showForm)}>
          <Ionicons name={showForm ? 'close-circle' : 'add-circle'} size={28} color="#6366f1" />
        </TouchableOpacity>
      </View>

      {/* Contribute Modal */}
      {selectedWallet && (
        <View style={styles.contributeModal}>
          <Text style={styles.modalTitle}>Add to {selectedWallet.name}</Text>
          <View style={styles.pickerContainer}>
            {selectedWallet.members?.map((m: any, idx: number) => (
              <TouchableOpacity
                key={idx}
                style={[styles.memberPick, contributeMember === m.name && styles.memberPickActive]}
                onPress={() => setContributeMember(m.name)}
              >
                <Text style={styles.memberPickText}>{m.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            style={styles.input}
            placeholder="Amount"
            placeholderTextColor="#6b7280"
            value={contributeAmount}
            onChangeText={setContributeAmount}
            keyboardType="numeric"
          />
          <View style={styles.modalButtons}>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setSelectedWallet(null)}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.addBtn} onPress={handleContribute}>
              <Text style={styles.addBtnText}>Add</Text>
            </TouchableOpacity>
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
                placeholder="Wallet Name (e.g., Trip Fund, Party)"
                placeholderTextColor="#6b7280"
                value={name}
                onChangeText={setName}
              />
              
              <TextInput
                style={styles.input}
                placeholder="Target Amount (optional)"
                placeholderTextColor="#6b7280"
                value={targetAmount}
                onChangeText={setTargetAmount}
                keyboardType="numeric"
              />

              <Text style={styles.sectionLabel}>Members</Text>
              {members.map((m, index) => (
                <View key={index} style={styles.memberInput}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    placeholder="Name"
                    placeholderTextColor="#6b7280"
                    value={m.name}
                    onChangeText={(v) => updateMember(index, 'name', v)}
                  />
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    placeholder="Phone"
                    placeholderTextColor="#6b7280"
                    value={m.phone}
                    onChangeText={(v) => updateMember(index, 'phone', v)}
                  />
                  <TouchableOpacity onPress={() => removeMember(index)}>
                    <Ionicons name="close-circle" size={24} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              ))}
              
              <TouchableOpacity style={styles.addMemberBtn} onPress={addMember}>
                <Ionicons name="add" size={20} color="#6366f1" />
                <Text style={styles.addMemberText}>Add Member</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
                onPress={handleSubmit}
                disabled={isLoading}
              >
                <Text style={styles.submitButtonText}>{isLoading ? 'Creating...' : 'Create Wallet'}</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      <FlatList
        data={wallets}
        renderItem={renderWallet}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="wallet-outline" size={48} color="#374151" />
            <Text style={styles.emptyText}>No shared wallets</Text>
            <Text style={styles.emptySubtext}>Pool money with friends for trips, events</Text>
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
  contributeModal: { backgroundColor: '#1a1a2e', margin: 20, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#6366f1' },
  modalTitle: { color: '#ffffff', fontSize: 18, fontWeight: '600', marginBottom: 12 },
  pickerContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  memberPick: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, backgroundColor: '#374151' },
  memberPickActive: { backgroundColor: '#6366f1' },
  memberPickText: { color: '#ffffff', fontSize: 14 },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 12 },
  cancelBtn: { flex: 1, padding: 12, borderRadius: 8, backgroundColor: '#374151', alignItems: 'center' },
  cancelBtnText: { color: '#9ca3af', fontWeight: '500' },
  addBtn: { flex: 1, padding: 12, borderRadius: 8, backgroundColor: '#6366f1', alignItems: 'center' },
  addBtnText: { color: '#ffffff', fontWeight: '500' },
  formScroll: { maxHeight: 350 },
  form: { paddingHorizontal: 20, paddingBottom: 16, gap: 10 },
  input: { backgroundColor: '#1a1a2e', borderRadius: 8, padding: 12, fontSize: 14, color: '#ffffff', borderWidth: 1, borderColor: '#374151' },
  sectionLabel: { color: '#9ca3af', fontSize: 14, marginTop: 8 },
  memberInput: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  addMemberBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, padding: 10 },
  addMemberText: { color: '#6366f1', fontSize: 14 },
  submitButton: { backgroundColor: '#6366f1', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  submitButtonDisabled: { opacity: 0.6 },
  submitButtonText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
  listContent: { paddingHorizontal: 20, paddingBottom: 20 },
  walletCard: { backgroundColor: '#1a1a2e', borderRadius: 12, padding: 16, marginBottom: 12 },
  walletHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  walletName: { color: '#ffffff', fontSize: 18, fontWeight: '600' },
  walletAmount: { flexDirection: 'row', alignItems: 'baseline', gap: 4, marginBottom: 8 },
  currentAmount: { color: '#8b5cf6', fontSize: 28, fontWeight: 'bold' },
  targetAmount: { color: '#6b7280', fontSize: 16 },
  progressContainer: { height: 6, backgroundColor: '#374151', borderRadius: 3, marginBottom: 12, overflow: 'hidden' },
  progressBar: { height: '100%', backgroundColor: '#8b5cf6', borderRadius: 3 },
  membersList: { borderTopWidth: 1, borderTopColor: '#374151', paddingTop: 12, gap: 8 },
  memberRow: { flexDirection: 'row', justifyContent: 'space-between' },
  memberName: { color: '#e5e7eb', fontSize: 14 },
  memberContribution: { color: '#10b981', fontSize: 14, fontWeight: '500' },
  tapHint: { color: '#6b7280', fontSize: 11, textAlign: 'center', marginTop: 8 },
  emptyContainer: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { color: '#9ca3af', fontSize: 16, marginTop: 12 },
  emptySubtext: { color: '#6b7280', fontSize: 14, marginTop: 4 },
});
