import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../src/context/AuthContext';
import { api } from '../src/services/api';

const BUCKETS = [
  { id: 'khana', name: 'Khana', icon: 'restaurant', color: '#f59e0b' },
  { id: 'ghar', name: 'Ghar', icon: 'home', color: '#6366f1' },
  { id: 'safar', name: 'Safar', icon: 'car', color: '#10b981' },
  { id: 'zarurat', name: 'Zarurat', icon: 'cart', color: '#ef4444' },
  { id: 'bachaav', name: 'Bachaav', icon: 'shield-checkmark', color: '#8b5cf6' },
];

const VALUE_TYPES = [
  { id: 'zarurat', name: 'Zarurat (Need)', color: '#6366f1' },
  { id: 'value', name: 'Value', color: '#10b981' },
  { id: 'waste', name: 'Waste', color: '#ef4444' },
];

export default function AddTransaction() {
  const router = useRouter();
  const { user } = useAuth();
  const [type, setType] = useState<'in' | 'out'>('out');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [bucket, setBucket] = useState('zarurat');
  const [valueType, setValueType] = useState('zarurat');
  const [isLoading, setIsLoading] = useState(false);
  const [showPause, setShowPause] = useState(false);

  const handleSubmit = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    // Money Pause feature for waste spending
    if (type === 'out' && valueType === 'waste' && !showPause) {
      setShowPause(true);
      return;
    }

    setIsLoading(true);
    try {
      await api.createTransaction({
        user_id: user!.id,
        amount: parseFloat(amount),
        type,
        bucket: type === 'out' ? bucket : undefined,
        description,
        value_type: type === 'out' ? valueType : 'zarurat',
      });
      router.back();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to add transaction');
    } finally {
      setIsLoading(false);
    }
  };

  if (showPause) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.pauseContainer}>
          <Ionicons name="pause-circle" size={80} color="#f59e0b" />
          <Text style={styles.pauseTitle}>Money Pause</Text>
          <Text style={styles.pauseMessage}>30 second rukna chahenge?</Text>
          <Text style={styles.pauseSubtext}>
            You marked this as waste spending. Take a moment to think if you really need it.
          </Text>
          
          <View style={styles.pauseAmount}>
            <Text style={styles.pauseAmountText}>₹{parseFloat(amount).toLocaleString('en-IN')}</Text>
          </View>

          <View style={styles.pauseButtons}>
            <TouchableOpacity
              style={styles.pauseCancelButton}
              onPress={() => {
                setShowPause(false);
                router.back();
              }}
            >
              <Text style={styles.pauseCancelText}>Skip This</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.pauseConfirmButton}
              onPress={() => {
                setShowPause(false);
                handleSubmit();
              }}
            >
              <Text style={styles.pauseConfirmText}>Add Anyway</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()}>
              <Ionicons name="close" size={28} color="#ffffff" />
            </TouchableOpacity>
            <Text style={styles.title}>Add Transaction</Text>
            <View style={{ width: 28 }} />
          </View>

          {/* Type Selector */}
          <View style={styles.typeSelector}>
            <TouchableOpacity
              style={[styles.typeButton, type === 'in' && styles.typeButtonActiveIn]}
              onPress={() => setType('in')}
            >
              <Ionicons name="arrow-down-circle" size={24} color={type === 'in' ? '#10b981' : '#6b7280'} />
              <Text style={[styles.typeText, type === 'in' && styles.typeTextActiveIn]}>Money In</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.typeButton, type === 'out' && styles.typeButtonActiveOut]}
              onPress={() => setType('out')}
            >
              <Ionicons name="arrow-up-circle" size={24} color={type === 'out' ? '#ef4444' : '#6b7280'} />
              <Text style={[styles.typeText, type === 'out' && styles.typeTextActiveOut]}>Money Out</Text>
            </TouchableOpacity>
          </View>

          {/* Amount Input */}
          <View style={styles.amountContainer}>
            <Text style={styles.currencySymbol}>₹</Text>
            <TextInput
              style={styles.amountInput}
              placeholder="0"
              placeholderTextColor="#374151"
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
              autoFocus
            />
          </View>

          {/* Description */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Description (optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="What was this for?"
              placeholderTextColor="#6b7280"
              value={description}
              onChangeText={setDescription}
            />
          </View>

          {/* Bucket Selection (only for Money Out) */}
          {type === 'out' && (
            <>
              <View style={styles.section}>
                <Text style={styles.label}>Category</Text>
                <View style={styles.bucketsGrid}>
                  {BUCKETS.map((b) => (
                    <TouchableOpacity
                      key={b.id}
                      style={[
                        styles.bucketButton,
                        bucket === b.id && { backgroundColor: b.color + '30', borderColor: b.color },
                      ]}
                      onPress={() => setBucket(b.id)}
                    >
                      <Ionicons
                        name={b.icon as any}
                        size={20}
                        color={bucket === b.id ? b.color : '#6b7280'}
                      />
                      <Text
                        style={[
                          styles.bucketText,
                          bucket === b.id && { color: b.color },
                        ]}
                      >
                        {b.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Value Type Selection */}
              <View style={styles.section}>
                <Text style={styles.label}>Type of Spend</Text>
                <View style={styles.valueTypeRow}>
                  {VALUE_TYPES.map((v) => (
                    <TouchableOpacity
                      key={v.id}
                      style={[
                        styles.valueTypeButton,
                        valueType === v.id && { backgroundColor: v.color + '30', borderColor: v.color },
                      ]}
                      onPress={() => setValueType(v.id)}
                    >
                      <Text
                        style={[
                          styles.valueTypeText,
                          valueType === v.id && { color: v.color },
                        ]}
                      >
                        {v.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </>
          )}

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={isLoading}
          >
            <Text style={styles.submitButtonText}>
              {isLoading ? 'Adding...' : 'Add Transaction'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
  },
  typeSelector: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  typeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#1a1a2e',
    borderWidth: 1,
    borderColor: '#374151',
  },
  typeButtonActiveIn: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderColor: '#10b981',
  },
  typeButtonActiveOut: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: '#ef4444',
  },
  typeText: {
    fontSize: 16,
    color: '#6b7280',
    fontWeight: '500',
  },
  typeTextActiveIn: {
    color: '#10b981',
  },
  typeTextActiveOut: {
    color: '#ef4444',
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  currencySymbol: {
    fontSize: 48,
    color: '#6b7280',
    marginRight: 8,
  },
  amountInput: {
    fontSize: 48,
    color: '#ffffff',
    fontWeight: 'bold',
    minWidth: 100,
    textAlign: 'center',
  },
  inputContainer: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    color: '#9ca3af',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#ffffff',
    borderWidth: 1,
    borderColor: '#374151',
  },
  section: {
    marginBottom: 24,
  },
  bucketsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  bucketButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: '#1a1a2e',
    borderWidth: 1,
    borderColor: '#374151',
  },
  bucketText: {
    color: '#6b7280',
    fontSize: 14,
  },
  valueTypeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  valueTypeButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: '#1a1a2e',
    borderWidth: 1,
    borderColor: '#374151',
    alignItems: 'center',
  },
  valueTypeText: {
    color: '#6b7280',
    fontSize: 12,
    fontWeight: '500',
  },
  submitButton: {
    backgroundColor: '#6366f1',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  // Pause styles
  pauseContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  pauseTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#f59e0b',
    marginTop: 24,
  },
  pauseMessage: {
    fontSize: 20,
    color: '#ffffff',
    marginTop: 12,
  },
  pauseSubtext: {
    fontSize: 16,
    color: '#9ca3af',
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 24,
  },
  pauseAmount: {
    marginTop: 32,
    padding: 24,
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#f59e0b',
  },
  pauseAmountText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#f59e0b',
  },
  pauseButtons: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 32,
    width: '100%',
  },
  pauseCancelButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#1a1a2e',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#374151',
  },
  pauseCancelText: {
    color: '#9ca3af',
    fontSize: 16,
    fontWeight: '600',
  },
  pauseConfirmButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#f59e0b',
    alignItems: 'center',
  },
  pauseConfirmText: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '600',
  },
});
