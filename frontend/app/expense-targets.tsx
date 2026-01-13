import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../src/context/AuthContext';
import { api } from '../src/services/api';

const BUCKETS = [
  { id: 'khana', name: 'Khana (Food)', icon: 'restaurant', color: '#f59e0b' },
  { id: 'ghar', name: 'Ghar (Home)', icon: 'home', color: '#6366f1' },
  { id: 'safar', name: 'Safar (Travel)', icon: 'car', color: '#10b981' },
  { id: 'zarurat', name: 'Zarurat (Needs)', icon: 'cart', color: '#ef4444' },
  { id: 'bachaav', name: 'Bachaav (Savings)', icon: 'shield-checkmark', color: '#8b5cf6' },
];

export default function ExpenseTargets() {
  const router = useRouter();
  const { user } = useAuth();
  const [targets, setTargets] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [editingBucket, setEditingBucket] = useState<string | null>(null);
  const [targetAmount, setTargetAmount] = useState('');

  const loadData = async () => {
    if (!user) return;
    try {
      const data = await api.getExpenseTargets(user.id);
      setTargets(data.targets || []);
      setSummary(data.summary);
    } catch (error) {
      console.error('Error loading targets:', error);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const handleSetTarget = async (bucket: string) => {
    if (!targetAmount || parseFloat(targetAmount) <= 0) {
      Alert.alert('Error', 'Enter valid amount');
      return;
    }
    try {
      await api.setExpenseTarget({
        user_id: user!.id,
        bucket,
        target_amount: parseFloat(targetAmount),
      });
      setEditingBucket(null);
      setTargetAmount('');
      loadData();
      Alert.alert('Success', 'Budget target set!');
    } catch (error) {
      Alert.alert('Error', 'Failed to set target');
    }
  };

  const getTargetForBucket = (bucketId: string) => {
    return targets.find(t => t.bucket === bucketId);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Ionicons name="pie-chart" size={24} color="#6366f1" />
          <Text style={styles.headerTitle}>Expense Targets</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Summary Card */}
        {summary && summary.total_target > 0 && (
          <View style={[styles.summaryCard, summary.over_budget && { borderColor: '#ef4444' }]}>
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Total Budget</Text>
                <Text style={styles.summaryValue}>₹{summary.total_target?.toLocaleString('en-IN')}</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Spent</Text>
                <Text style={[styles.summaryValue, { color: summary.over_budget ? '#ef4444' : '#f59e0b' }]}>
                  ₹{summary.total_spent?.toLocaleString('en-IN')}
                </Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Remaining</Text>
                <Text style={[styles.summaryValue, { color: '#10b981' }]}>
                  ₹{summary.remaining?.toLocaleString('en-IN')}
                </Text>
              </View>
            </View>
            {summary.over_budget && (
              <View style={styles.overBudgetWarning}>
                <Ionicons name="warning" size={16} color="#ef4444" />
                <Text style={styles.overBudgetText}>Over Budget!</Text>
              </View>
            )}
          </View>
        )}

        {/* Bucket Cards */}
        <Text style={styles.sectionTitle}>Set Spending Limits by Category</Text>
        
        {BUCKETS.map((bucket) => {
          const target = getTargetForBucket(bucket.id);
          const isEditing = editingBucket === bucket.id;
          
          return (
            <View key={bucket.id} style={styles.bucketCard}>
              <View style={styles.bucketHeader}>
                <View style={[styles.bucketIconBg, { backgroundColor: bucket.color + '20' }]}>
                  <Ionicons name={bucket.icon as any} size={24} color={bucket.color} />
                </View>
                <View style={styles.bucketInfo}>
                  <Text style={styles.bucketName}>{bucket.name}</Text>
                  {target && (
                    <View style={styles.bucketStats}>
                      <Text style={styles.bucketSpent}>₹{target.spent?.toLocaleString('en-IN')} spent</Text>
                      <Text style={styles.bucketOf}> of </Text>
                      <Text style={styles.bucketTarget}>₹{target.target?.toLocaleString('en-IN')}</Text>
                    </View>
                  )}
                </View>
                <TouchableOpacity 
                  style={[styles.editBtn, { backgroundColor: bucket.color }]}
                  onPress={() => {
                    setEditingBucket(isEditing ? null : bucket.id);
                    setTargetAmount(target?.target?.toString() || '');
                  }}
                >
                  <Ionicons name={isEditing ? 'close' : 'pencil'} size={16} color="#ffffff" />
                </TouchableOpacity>
              </View>

              {/* Progress Bar */}
              {target && (
                <View style={styles.progressSection}>
                  <View style={styles.progressBarBg}>
                    <View 
                      style={[
                        styles.progressBarFill, 
                        { 
                          width: `${Math.min(target.percentage || 0, 100)}%`,
                          backgroundColor: target.over_budget ? '#ef4444' : bucket.color
                        }
                      ]} 
                    />
                  </View>
                  <Text style={[styles.progressText, { color: target.over_budget ? '#ef4444' : bucket.color }]}>
                    {target.percentage?.toFixed(0)}%
                  </Text>
                </View>
              )}

              {/* Edit Form */}
              {isEditing && (
                <View style={styles.editForm}>
                  <View style={styles.inputRow}>
                    <Text style={styles.inputLabel}>Monthly Limit: ₹</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="5000"
                      placeholderTextColor="#6b7280"
                      value={targetAmount}
                      onChangeText={setTargetAmount}
                      keyboardType="numeric"
                      autoFocus
                    />
                  </View>
                  <TouchableOpacity 
                    style={[styles.saveBtn, { backgroundColor: bucket.color }]}
                    onPress={() => handleSetTarget(bucket.id)}
                  >
                    <Ionicons name="checkmark" size={18} color="#ffffff" />
                    <Text style={styles.saveBtnText}>Set Target</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Status */}
              {target && !isEditing && (
                <View style={styles.statusRow}>
                  <Ionicons 
                    name={target.over_budget ? 'alert-circle' : 'checkmark-circle'} 
                    size={16} 
                    color={target.over_budget ? '#ef4444' : '#10b981'} 
                  />
                  <Text style={[styles.statusText, { color: target.over_budget ? '#ef4444' : '#10b981' }]}>
                    {target.over_budget 
                      ? `Over by ₹${(target.spent - target.target).toLocaleString('en-IN')}`
                      : `₹${target.remaining?.toLocaleString('en-IN')} remaining`
                    }
                  </Text>
                </View>
              )}

              {!target && !isEditing && (
                <TouchableOpacity 
                  style={styles.noTargetBtn}
                  onPress={() => {
                    setEditingBucket(bucket.id);
                    setTargetAmount('');
                  }}
                >
                  <Ionicons name="add" size={16} color="#6b7280" />
                  <Text style={styles.noTargetText}>Set budget limit</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })}

        {/* Tips */}
        <View style={styles.tipsCard}>
          <Ionicons name="bulb" size={20} color="#f59e0b" />
          <Text style={styles.tipsTitle}>Pro Tip</Text>
          <Text style={styles.tipsText}>
            Set realistic spending limits for each category. When you approach the limit, you'll know it's time to slow down!
          </Text>
        </View>

        {/* Branding */}
        <View style={styles.branding}>
          <Text style={styles.brandingText}>AD Group Products (Namit)</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a0f' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#1a1a2e' },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#1a1a2e', alignItems: 'center', justifyContent: 'center' },
  headerCenter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#ffffff' },
  scrollView: { flex: 1, padding: 16 },
  summaryCard: { backgroundColor: '#1a1a2e', borderRadius: 14, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: '#6366f1' },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryItem: { alignItems: 'center' },
  summaryLabel: { color: '#6b7280', fontSize: 12 },
  summaryValue: { color: '#ffffff', fontSize: 18, fontWeight: '700', marginTop: 4 },
  overBudgetWarning: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#374151' },
  overBudgetText: { color: '#ef4444', fontSize: 14, fontWeight: '600' },
  sectionTitle: { color: '#9ca3af', fontSize: 14, marginBottom: 12 },
  bucketCard: { backgroundColor: '#1a1a2e', borderRadius: 14, padding: 14, marginBottom: 12 },
  bucketHeader: { flexDirection: 'row', alignItems: 'center' },
  bucketIconBg: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  bucketInfo: { flex: 1, marginLeft: 12 },
  bucketName: { color: '#ffffff', fontSize: 15, fontWeight: '600' },
  bucketStats: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  bucketSpent: { color: '#f59e0b', fontSize: 12 },
  bucketOf: { color: '#6b7280', fontSize: 12 },
  bucketTarget: { color: '#e5e7eb', fontSize: 12 },
  editBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  progressSection: { flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 10 },
  progressBarBg: { flex: 1, height: 6, backgroundColor: '#374151', borderRadius: 3, overflow: 'hidden' },
  progressBarFill: { height: '100%', borderRadius: 3 },
  progressText: { fontSize: 12, fontWeight: '600', width: 40, textAlign: 'right' },
  editForm: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#374151' },
  inputRow: { flexDirection: 'row', alignItems: 'center' },
  inputLabel: { color: '#9ca3af', fontSize: 14 },
  input: { flex: 1, backgroundColor: '#0a0a0f', borderRadius: 8, padding: 10, fontSize: 16, color: '#ffffff', marginLeft: 8, borderWidth: 1, borderColor: '#374151' },
  saveBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 12, borderRadius: 8, marginTop: 10 },
  saveBtnText: { color: '#ffffff', fontWeight: '600' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  statusText: { fontSize: 12 },
  noTargetBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, marginTop: 10, padding: 10, backgroundColor: '#0a0a0f', borderRadius: 8, borderWidth: 1, borderColor: '#374151', borderStyle: 'dashed' },
  noTargetText: { color: '#6b7280', fontSize: 13 },
  tipsCard: { backgroundColor: 'rgba(245, 158, 11, 0.1)', borderRadius: 12, padding: 14, marginTop: 8, borderWidth: 1, borderColor: 'rgba(245, 158, 11, 0.3)' },
  tipsTitle: { color: '#f59e0b', fontSize: 14, fontWeight: '600', marginTop: 4 },
  tipsText: { color: '#9ca3af', fontSize: 13, marginTop: 6, lineHeight: 18 },
  branding: { padding: 20, alignItems: 'center' },
  brandingText: { color: '#4b5563', fontSize: 11 },
});
