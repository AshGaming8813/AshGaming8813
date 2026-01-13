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

export default function Goals() {
  const router = useRouter();
  const { user } = useAuth();
  const [goals, setGoals] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [description, setDescription] = useState('');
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
        description,
      });
      setShowForm(false);
      setName('');
      setTargetAmount('');
      setDescription('');
      loadData();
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
        Alert.alert('Congratulations!', 'Goal completed!');
      }
      setAddingTo(null);
      setAddAmount('');
      loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to add to goal');
    }
  };

  const handleDelete = async (goalId: string) => {
    Alert.alert('Delete Goal', 'Are you sure?', [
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

  const renderGoal = ({ item }: { item: any }) => {
    const progress = item.progress || 0;
    
    return (
      <TouchableOpacity 
        style={styles.goalCard}
        onPress={() => setAddingTo(item)}
        onLongPress={() => handleDelete(item.id)}
      >
        <View style={styles.goalHeader}>
          <Ionicons name="flag" size={24} color="#10b981" />
          <View style={styles.goalInfo}>
            <Text style={styles.goalName}>{item.name}</Text>
            {item.description && <Text style={styles.goalDesc}>{item.description}</Text>}
          </View>
        </View>
        
        <View style={styles.goalProgress}>
          <View style={styles.progressContainer}>
            <View style={[styles.progressBar, { width: `${Math.min(progress, 100)}%` }]} />
          </View>
          <Text style={styles.progressText}>{progress.toFixed(0)}%</Text>
        </View>
        
        <View style={styles.goalAmounts}>
          <View style={styles.amountCol}>
            <Text style={styles.amountLabel}>Saved</Text>
            <Text style={styles.savedAmount}>₹{item.current_amount?.toLocaleString('en-IN') || 0}</Text>
          </View>
          <View style={styles.amountCol}>
            <Text style={styles.amountLabel}>Target</Text>
            <Text style={styles.targetAmount}>₹{item.target_amount?.toLocaleString('en-IN')}</Text>
          </View>
          <View style={styles.amountCol}>
            <Text style={styles.amountLabel}>Remaining</Text>
            <Text style={styles.remainingAmount}>₹{(item.target_amount - (item.current_amount || 0)).toLocaleString('en-IN')}</Text>
          </View>
        </View>
        
        {item.days_left !== undefined && (
          <Text style={styles.daysLeft}>{item.days_left} days left</Text>
        )}
        
        <Text style={styles.tapHint}>Tap to add money • Long press to delete</Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Savings Goals</Text>
        <TouchableOpacity onPress={() => setShowForm(!showForm)}>
          <Ionicons name={showForm ? 'close-circle' : 'add-circle'} size={28} color="#6366f1" />
        </TouchableOpacity>
      </View>

      {/* Add to Goal Modal */}
      {addingTo && (
        <View style={styles.addModal}>
          <Text style={styles.modalTitle}>Add to "{addingTo.name}"</Text>
          <TextInput
            style={styles.input}
            placeholder="Amount to add"
            placeholderTextColor="#6b7280"
            value={addAmount}
            onChangeText={setAddAmount}
            keyboardType="numeric"
            autoFocus
          />
          <View style={styles.modalButtons}>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setAddingTo(null)}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.addBtn} onPress={handleAddToGoal}>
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
                placeholder="Goal Name (e.g., New Phone, Vacation)"
                placeholderTextColor="#6b7280"
                value={name}
                onChangeText={setName}
              />
              
              <TextInput
                style={styles.input}
                placeholder="Target Amount"
                placeholderTextColor="#6b7280"
                value={targetAmount}
                onChangeText={setTargetAmount}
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
                <Text style={styles.submitButtonText}>{isLoading ? 'Creating...' : 'Create Goal'}</Text>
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
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="flag-outline" size={48} color="#374151" />
            <Text style={styles.emptyText}>No goals yet</Text>
            <Text style={styles.emptySubtext}>Set savings goals and track progress</Text>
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
  addModal: { backgroundColor: '#1a1a2e', margin: 20, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#10b981' },
  modalTitle: { color: '#ffffff', fontSize: 18, fontWeight: '600', marginBottom: 12 },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 12 },
  cancelBtn: { flex: 1, padding: 12, borderRadius: 8, backgroundColor: '#374151', alignItems: 'center' },
  cancelBtnText: { color: '#9ca3af', fontWeight: '500' },
  addBtn: { flex: 1, padding: 12, borderRadius: 8, backgroundColor: '#10b981', alignItems: 'center' },
  addBtnText: { color: '#ffffff', fontWeight: '500' },
  formScroll: { maxHeight: 250 },
  form: { paddingHorizontal: 20, paddingBottom: 16, gap: 10 },
  input: { backgroundColor: '#1a1a2e', borderRadius: 8, padding: 12, fontSize: 14, color: '#ffffff', borderWidth: 1, borderColor: '#374151' },
  submitButton: { backgroundColor: '#6366f1', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  submitButtonDisabled: { opacity: 0.6 },
  submitButtonText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
  listContent: { paddingHorizontal: 20, paddingBottom: 20 },
  goalCard: { backgroundColor: '#1a1a2e', borderRadius: 12, padding: 16, marginBottom: 12 },
  goalHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 12 },
  goalInfo: { flex: 1 },
  goalName: { color: '#ffffff', fontSize: 18, fontWeight: '600' },
  goalDesc: { color: '#9ca3af', fontSize: 13, marginTop: 2 },
  goalProgress: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  progressContainer: { flex: 1, height: 8, backgroundColor: '#374151', borderRadius: 4, overflow: 'hidden' },
  progressBar: { height: '100%', backgroundColor: '#10b981', borderRadius: 4 },
  progressText: { color: '#10b981', fontSize: 14, fontWeight: '600', width: 45, textAlign: 'right' },
  goalAmounts: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#374151', paddingTop: 12 },
  amountCol: { alignItems: 'center' },
  amountLabel: { color: '#6b7280', fontSize: 11 },
  savedAmount: { color: '#10b981', fontSize: 16, fontWeight: '600', marginTop: 2 },
  targetAmount: { color: '#6366f1', fontSize: 16, fontWeight: '600', marginTop: 2 },
  remainingAmount: { color: '#f59e0b', fontSize: 16, fontWeight: '600', marginTop: 2 },
  daysLeft: { color: '#9ca3af', fontSize: 12, textAlign: 'center', marginTop: 8 },
  tapHint: { color: '#6b7280', fontSize: 11, textAlign: 'center', marginTop: 8 },
  emptyContainer: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { color: '#9ca3af', fontSize: 16, marginTop: 12 },
  emptySubtext: { color: '#6b7280', fontSize: 14, marginTop: 4 },
});
