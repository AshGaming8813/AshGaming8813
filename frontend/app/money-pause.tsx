import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function MoneyPause() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const amount = params.amount as string || '0';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Ionicons name="pause-circle" size={100} color="#f59e0b" />
        
        <Text style={styles.title}>Money Pause</Text>
        <Text style={styles.message}>30 second rukna chahenge?</Text>
        
        <View style={styles.amountContainer}>
          <Text style={styles.amountLabel}>Amount</Text>
          <Text style={styles.amount}>₹{parseFloat(amount).toLocaleString('en-IN')}</Text>
        </View>

        <Text style={styles.hint}>
          This is marked as unnecessary spend. Take a moment to think if you really need it.
        </Text>

        <View style={styles.buttons}>
          <TouchableOpacity style={styles.cancelButton} onPress={() => router.back()}>
            <Text style={styles.cancelText}>Don't Spend</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.confirmButton} onPress={() => router.back()}>
            <Text style={styles.confirmText}>Add Anyway</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#f59e0b',
    marginTop: 24,
  },
  message: {
    fontSize: 20,
    color: '#ffffff',
    marginTop: 12,
  },
  amountContainer: {
    marginTop: 32,
    padding: 24,
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#f59e0b',
    alignItems: 'center',
  },
  amountLabel: {
    color: '#9ca3af',
    fontSize: 14,
  },
  amount: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#f59e0b',
    marginTop: 8,
  },
  hint: {
    fontSize: 16,
    color: '#9ca3af',
    textAlign: 'center',
    marginTop: 24,
    lineHeight: 24,
  },
  buttons: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 40,
    width: '100%',
  },
  cancelButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#10b981',
    alignItems: 'center',
  },
  cancelText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  confirmButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#374151',
    alignItems: 'center',
  },
  confirmText: {
    color: '#9ca3af',
    fontSize: 16,
    fontWeight: '600',
  },
});
