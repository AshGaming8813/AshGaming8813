import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  SafeAreaView,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/services/api';

const BUCKET_ICONS: { [key: string]: any } = {
  khana: 'restaurant',
  ghar: 'home',
  safar: 'car',
  zarurat: 'cart',
  bachaav: 'shield-checkmark',
};

const BUCKET_COLORS: { [key: string]: string } = {
  khana: '#f59e0b',
  ghar: '#6366f1',
  safar: '#10b981',
  zarurat: '#ef4444',
  bachaav: '#8b5cf6',
};

export default function BucketsScreen() {
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [buckets, setBuckets] = useState<any[]>([]);
  const [flow, setFlow] = useState({ money_out: 0 });

  const loadData = async () => {
    if (!user) return;
    try {
      const [bucketsData, flowData] = await Promise.all([
        api.getBuckets(user.id),
        api.getMoneyFlow(user.id, 'month'),
      ]);
      setBuckets(bucketsData);
      setFlow(flowData);
    } catch (error) {
      console.error('Error loading buckets:', error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [user])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6366f1" />
        }
      >
        <View style={styles.header}>
          <Text style={styles.title}>Money Buckets</Text>
          <Text style={styles.subtitle}>Where your money flows</Text>
        </View>

        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>Total Spent This Month</Text>
          <Text style={styles.totalAmount}>₹{flow.money_out?.toLocaleString('en-IN') || 0}</Text>
        </View>

        <View style={styles.bucketsContainer}>
          {buckets.map((bucket) => (
            <View key={bucket.bucket} style={styles.bucketCard}>
              <View style={styles.bucketHeader}>
                <View style={[styles.bucketIcon, { backgroundColor: BUCKET_COLORS[bucket.bucket] + '20' }]}>
                  <Ionicons
                    name={BUCKET_ICONS[bucket.bucket]}
                    size={24}
                    color={BUCKET_COLORS[bucket.bucket]}
                  />
                </View>
                <View style={styles.bucketInfo}>
                  <Text style={styles.bucketName}>{bucket.name}</Text>
                  <Text style={styles.bucketAmount}>₹{bucket.spent.toLocaleString('en-IN')}</Text>
                </View>
                <Text style={styles.bucketPercentage}>{bucket.percentage.toFixed(0)}%</Text>
              </View>
              
              {/* Drain visualization */}
              <View style={styles.drainContainer}>
                <View
                  style={[
                    styles.drainFill,
                    {
                      width: `${Math.min(bucket.percentage, 100)}%`,
                      backgroundColor: BUCKET_COLORS[bucket.bucket],
                    },
                  ]}
                />
              </View>
            </View>
          ))}
        </View>

        {/* Legend */}
        <View style={styles.legend}>
          <Text style={styles.legendTitle}>Bucket Guide</Text>
          <View style={styles.legendItem}>
            <Ionicons name="restaurant" size={16} color="#f59e0b" />
            <Text style={styles.legendText}>Khana - Food & Dining</Text>
          </View>
          <View style={styles.legendItem}>
            <Ionicons name="home" size={16} color="#6366f1" />
            <Text style={styles.legendText}>Ghar - Home & Bills</Text>
          </View>
          <View style={styles.legendItem}>
            <Ionicons name="car" size={16} color="#10b981" />
            <Text style={styles.legendText}>Safar - Travel & Transport</Text>
          </View>
          <View style={styles.legendItem}>
            <Ionicons name="cart" size={16} color="#ef4444" />
            <Text style={styles.legendText}>Zarurat - Daily Needs</Text>
          </View>
          <View style={styles.legendItem}>
            <Ionicons name="shield-checkmark" size={16} color="#8b5cf6" />
            <Text style={styles.legendText}>Bachaav - Savings</Text>
          </View>
        </View>

        <View style={styles.bottomPadding} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingTop: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  subtitle: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 4,
  },
  totalCard: {
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 16,
    backgroundColor: '#1a1a2e',
    marginBottom: 20,
  },
  totalLabel: {
    color: '#9ca3af',
    fontSize: 14,
  },
  totalAmount: {
    color: '#ffffff',
    fontSize: 32,
    fontWeight: 'bold',
    marginTop: 4,
  },
  bucketsContainer: {
    paddingHorizontal: 20,
    gap: 12,
  },
  bucketCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    padding: 16,
  },
  bucketHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bucketIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bucketInfo: {
    flex: 1,
    marginLeft: 12,
  },
  bucketName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  bucketAmount: {
    color: '#9ca3af',
    fontSize: 14,
    marginTop: 2,
  },
  bucketPercentage: {
    color: '#6366f1',
    fontSize: 18,
    fontWeight: 'bold',
  },
  drainContainer: {
    height: 6,
    backgroundColor: '#374151',
    borderRadius: 3,
    marginTop: 12,
    overflow: 'hidden',
  },
  drainFill: {
    height: '100%',
    borderRadius: 3,
  },
  legend: {
    marginHorizontal: 20,
    marginTop: 24,
    padding: 16,
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
  },
  legendTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  legendText: {
    color: '#9ca3af',
    fontSize: 14,
  },
  bottomPadding: {
    height: 40,
  },
});
