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

const GOAL_ICONS = [
  { id: 'phone-portrait', name: 'Phone', color: '#6366f1' },
  { id: 'car', name: 'Car', color: '#10b981' },
  { id: 'home', name: 'Home', color: '#f59e0b' },
  { id: 'airplane', name: 'Travel', color: '#8b5cf6' },
  { id: 'laptop', name: 'Laptop', color: '#06b6d4' },
  { id: 'school', name: 'Education', color: '#ec4899' },
  { id: 'medkit', name: 'Health', color: '#ef4444' },
  { id: 'gift', name: 'Gift', color: '#f97316' },
  { id: 'diamond', name: 'Jewelry', color: '#a855f7' },
  { id: 'bicycle', name: 'Bike', color: '#22c55e' },
  { id: 'camera', name: 'Camera', color: '#3b82f6' },
  { id: 'musical-notes', name: 'Music', color: '#e11d48' },
];

export default function Goals() {
  const router = useRouter();
  const { user } = useAuth();
  const [goals, setGoals] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [description, setDescription] = useState('');
  const [selectedIcon, setSelectedIcon] = useState(GOAL_ICONS[0]);
  const [isLoading, setIsLoading] = useState(false);
  const [addingTo, setAddingTo] = useState<any>(null);
  const [addAmount, setAddAmount] = useState('');

  const loadData = async () => {
    if (!user) return;
    try {
      const data = await api.getGoals(user.id);
      setGoals(data.goals || []);
    } catch (error) {
      console.error('Error loading goals:', error);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const handleSubmit = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter goal name');
      return;
    }
    if (!targetAmount || parseFloat(targetAmount) <= 0) {
      Alert.alert('Error', 'Please enter target amount');
      return;
    }

    setIsLoading(true);
    try {
      await api.createGoal({
        user_id: user!.id,
        name: name.trim(),
        target_amount: parseFloat(targetAmount),
        description: `${selectedIcon.id}|${selectedIcon.color}|${description}`,
      });
      setShowForm(false);
      setName('');
      setTargetAmount('');
      setDescription('');
      setSelectedIcon(GOAL_ICONS[0]);
      loadData();
      Alert.alert('Success', 'Goal created! Start saving now.');
    } catch (error) {
      Alert.alert('Error', 'Failed to create goal');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddToGoal = async () => {
    if (!addingTo || !addAmount || parseFloat(addAmount) <= 0) {
      Alert.alert('Error', 'Enter valid amount');
      return;
    }
    try {
      const result = await api.addToGoal(addingTo.id, parseFloat(addAmount));
      if (result.completed) {
        Alert.alert('🎉 Congratulations!', 'You achieved your goal!');
      } else {
        Alert.alert('Success', `₹${addAmount} added to your goal!`);
      }
      setAddingTo(null);
      setAddAmount('');
      loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to add to goal');
    }
  };

  const handleDelete = async (goalId: string) => {
    Alert.alert('Delete Goal', 'Are you sure you want to delete this goal?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.deleteGoal(goalId);
            loadData();
          } catch (error) {
            Alert.alert('Error', 'Failed to delete');
          }
        },
      },
    ]);
  };

  const parseGoalIcon = (desc: string) => {
    if (!desc) return { icon: 'flag', color: '#10b981', text: '' };
    const parts = desc.split('|');
    if (parts.length >= 2) {
      return { icon: parts[0], color: parts[1], text: parts[2] || '' };
    }
    return { icon: 'flag', color: '#10b981', text: desc };
  };

  const renderGoal = ({ item }: { item: any }) => {
    const progress = item.progress || 0;
    const { icon, color, text } = parseGoalIcon(item.description);
    const remaining = item.target_amount - (item.current_amount || 0);
    
    return (
      <TouchableOpacity 
        style={styles.goalCard}
        onPress={() => setAddingTo(item)}
        onLongPress={() => handleDelete(item.id)}
        activeOpacity={0.8}
      >
        <View style={[styles.goalIconBg, { backgroundColor: color + '20' }]}>
          <Ionicons name={icon as any} size={32} color={color} />
        </View>
        
        <View style={styles.goalContent}>
          <Text style={styles.goalName}>{item.name}</Text>
          {text && <Text style={styles.goalDesc}>{text}</Text>}
          
          <View style={styles.progressSection}>
            <View style={styles.progressBarBg}>
              <View style={[styles.progressBarFill, { width: `${Math.min(progress, 100)}%`, backgroundColor: color }]} />
            </View>
            <Text style={[styles.progressPercent, { color }]}>{progress.toFixed(0)}%</Text>
          </View>
          
          <View style={styles.amountRow}>
            <View style={styles.amountItem}>
              <Text style={styles.amountLabel}>Saved</Text>
              <Text style={[styles.amountValue, { color }]}>₹{(item.current_amount || 0).toLocaleString('en-IN')}</Text>
            </View>
            <View style={styles.amountItem}>
              <Text style={styles.amountLabel}>Target</Text>
              <Text style={styles.amountValue}>₹{item.target_amount?.toLocaleString('en-IN')}</Text>
            </View>
            <View style={styles.amountItem}>
              <Text style={styles.amountLabel}>Need</Text>
              <Text style={[styles.amountValue, { color: '#f59e0b' }]}>₹{remaining.toLocaleString('en-IN')}</Text>
            </View>
          </View>
        </View>
        
        <TouchableOpacity style={[styles.addMoneyBtn, { backgroundColor: color }]} onPress={() => setAddingTo(item)}>
          <Ionicons name="add" size={20} color="#ffffff" />
        </TouchableOpacity>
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
          <Ionicons name="flag" size={24} color="#10b981" />
          <Text style={styles.headerTitle}>Savings Goals</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowForm(!showForm)}>
          <Ionicons name={showForm ? 'close' : 'add'} size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {/* Add to Goal Modal */}
      {addingTo && (
        <View style={styles.modalOverlay}>
          <View style={styles.addModal}>
            <View style={styles.modalHeader}>
              <Ionicons name={parseGoalIcon(addingTo.description).icon as any} size={28} color={parseGoalIcon(addingTo.description).color} />
              <Text style={styles.modalTitle}>{addingTo.name}</Text>
            </View>
            <Text style={styles.modalSubtitle}>Add money to this goal</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Enter amount"
              placeholderTextColor="#6b7280"
              value={addAmount}
              onChangeText={setAddAmount}
              keyboardType="numeric"
              autoFocus
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => { setAddingTo(null); setAddAmount(''); }}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.confirmBtn, { backgroundColor: parseGoalIcon(addingTo.description).color }]} onPress={handleAddToGoal}>
                <Ionicons name="add-circle" size={18} color="#ffffff" />
                <Text style={styles.confirmBtnText}>Add Money</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Add Form */}
      {showForm && (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView style={styles.formScroll} showsVerticalScrollIndicator={false}>
            <View style={styles.form}>
              <Text style={styles.formTitle}>Create New Goal</Text>
              
              <Text style={styles.inputLabel}>Choose Icon</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.iconPicker}>
                {GOAL_ICONS.map((icon) => (
                  <TouchableOpacity
                    key={icon.id}
                    style={[styles.iconOption, selectedIcon.id === icon.id && { backgroundColor: icon.color + '30', borderColor: icon.color }]}
                    onPress={() => setSelectedIcon(icon)}
                  >
                    <Ionicons name={icon.id as any} size={24} color={icon.color} />
                    <Text style={[styles.iconLabel, { color: icon.color }]}>{icon.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              
              <Text style={styles.inputLabel}>Goal Name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., New iPhone, Vacation"
                placeholderTextColor="#6b7280"
                value={name}
                onChangeText={setName}
              />
              
              <Text style={styles.inputLabel}>Target Amount</Text>
              <View style={styles.amountInputRow}>
                <Text style={styles.currencySymbol}>₹</Text>
                <TextInput
                  style={styles.amountInput}
                  placeholder="50,000"
                  placeholderTextColor="#6b7280"
                  value={targetAmount}
                  onChangeText={setTargetAmount}
                  keyboardType="numeric"
                />
              </View>
              
              <Text style={styles.inputLabel}>Note (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="Why this goal matters..."
                placeholderTextColor="#6b7280"
                value={description}
                onChangeText={setDescription}
              />

              <TouchableOpacity
                style={[styles.submitButton, { backgroundColor: selectedIcon.color }, isLoading && styles.submitButtonDisabled]}
                onPress={handleSubmit}
                disabled={isLoading}
              >
                <Ionicons name="flag" size={20} color="#ffffff" />
                <Text style={styles.submitButtonText}>{isLoading ? 'Creating...' : 'Set Goal'}</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      <FlatList
        data={goals}
        renderItem={renderGoal}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconBg}>
              <Ionicons name="flag-outline" size={48} color="#6366f1" />
            </View>
            <Text style={styles.emptyTitle}>No Goals Yet</Text>
            <Text style={styles.emptySubtext}>Set a savings goal and watch your progress!</Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => setShowForm(true)}>
              <Ionicons name="add" size={20} color="#ffffff" />
              <Text style={styles.emptyBtnText}>Create First Goal</Text>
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
  addBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#10b981', alignItems: 'center', justifyContent: 'center' },
  modalOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 100, justifyContent: 'center', padding: 20 },
  addModal: { backgroundColor: '#1a1a2e', borderRadius: 20, padding: 24, borderWidth: 1, borderColor: '#374151' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#ffffff' },
  modalSubtitle: { color: '#9ca3af', fontSize: 14, marginTop: 4, marginBottom: 16 },
  modalInput: { backgroundColor: '#0a0a0f', borderRadius: 12, padding: 16, fontSize: 18, color: '#ffffff', borderWidth: 1, borderColor: '#374151', textAlign: 'center' },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 16 },
  cancelBtn: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: '#374151', alignItems: 'center' },
  cancelBtnText: { color: '#9ca3af', fontWeight: '600', fontSize: 15 },
  confirmBtn: { flex: 1, flexDirection: 'row', padding: 14, borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 6 },
  confirmBtnText: { color: '#ffffff', fontWeight: '600', fontSize: 15 },
  formScroll: { maxHeight: 420 },
  form: { padding: 20 },
  formTitle: { fontSize: 20, fontWeight: '700', color: '#ffffff', marginBottom: 16, textAlign: 'center' },
  inputLabel: { color: '#9ca3af', fontSize: 13, marginBottom: 8, marginTop: 12 },
  iconPicker: { marginBottom: 8 },
  iconOption: { alignItems: 'center', padding: 12, borderRadius: 12, marginRight: 10, backgroundColor: '#1a1a2e', borderWidth: 2, borderColor: 'transparent', minWidth: 70 },
  iconLabel: { fontSize: 10, marginTop: 4 },
  input: { backgroundColor: '#1a1a2e', borderRadius: 12, padding: 14, fontSize: 15, color: '#ffffff', borderWidth: 1, borderColor: '#374151' },
  amountInputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1a1a2e', borderRadius: 12, borderWidth: 1, borderColor: '#374151' },
  currencySymbol: { fontSize: 20, color: '#6b7280', paddingLeft: 14 },
  amountInput: { flex: 1, padding: 14, fontSize: 18, color: '#ffffff' },
  submitButton: { flexDirection: 'row', padding: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 20 },
  submitButtonDisabled: { opacity: 0.6 },
  submitButtonText: { color: '#ffffff', fontSize: 16, fontWeight: '700' },
  listContent: { padding: 16, paddingBottom: 60 },
  goalCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1a1a2e', borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#252538' },
  goalIconBg: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  goalContent: { flex: 1, marginLeft: 12 },
  goalName: { color: '#ffffff', fontSize: 16, fontWeight: '700' },
  goalDesc: { color: '#6b7280', fontSize: 12, marginTop: 2 },
  progressSection: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 8 },
  progressBarBg: { flex: 1, height: 6, backgroundColor: '#374151', borderRadius: 3, overflow: 'hidden' },
  progressBarFill: { height: '100%', borderRadius: 3 },
  progressPercent: { fontSize: 12, fontWeight: '700', width: 38, textAlign: 'right' },
  amountRow: { flexDirection: 'row', marginTop: 8, gap: 12 },
  amountItem: {},
  amountLabel: { color: '#6b7280', fontSize: 10 },
  amountValue: { color: '#e5e7eb', fontSize: 13, fontWeight: '600' },
  addMoneyBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  emptyContainer: { alignItems: 'center', paddingVertical: 60 },
  emptyIconBg: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#1a1a2e', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  emptyTitle: { color: '#ffffff', fontSize: 20, fontWeight: '700' },
  emptySubtext: { color: '#6b7280', fontSize: 14, marginTop: 8, textAlign: 'center' },
  emptyBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#6366f1', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 12, marginTop: 20 },
  emptyBtnText: { color: '#ffffff', fontWeight: '600' },
  branding: { padding: 12, alignItems: 'center', borderTopWidth: 1, borderTopColor: '#1a1a2e' },
  brandingText: { color: '#4b5563', fontSize: 11 },
});
