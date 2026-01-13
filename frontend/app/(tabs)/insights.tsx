import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/services/api';

export default function InsightsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [intelligence, setIntelligence] = useState<any>(null);
  const [story, setStory] = useState<string | null>(null);
  const [loadingStory, setLoadingStory] = useState(false);
  const [borrowLend, setBorrowLend] = useState<any>(null);

  const loadData = async () => {
    if (!user) return;
    try {
      const [intelData, blData] = await Promise.all([
        api.getIntelligence(user.id),
        api.getBorrowLend(user.id),
      ]);
      setIntelligence(intelData);
      setBorrowLend(blData);
    } catch (error) {
      console.error('Error loading insights:', error);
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

  const loadStory = async () => {
    if (!user) return;
    setLoadingStory(true);
    try {
      const storyData = await api.getMoneyStory(user.id);
      setStory(storyData.story);
    } catch (error) {
      console.error('Error loading story:', error);
    } finally {
      setLoadingStory(false);
    }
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
          <Text style={styles.title}>Money Insights</Text>
          <Text style={styles.subtitle}>Your money intelligence</Text>
        </View>

        {/* Leak Detector */}
        {intelligence && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="water" size={24} color="#ef4444" />
              <Text style={styles.cardTitle}>Money Leak Detector</Text>
            </View>
            <Text style={styles.leakAmount}>₹{intelligence.leak_amount.toLocaleString('en-IN')}</Text>
            <Text style={styles.leakMessage}>{intelligence.leak_message}</Text>
            {intelligence.leak_items?.length > 0 && (
              <View style={styles.leakItems}>
                {intelligence.leak_items.slice(0, 3).map((item: any, index: number) => (
                  <View key={index} style={styles.leakItem}>
                    <Text style={styles.leakItemName}>{item.name}</Text>
                    <Text style={styles.leakItemAmount}>₹{item.total.toFixed(0)} ({item.count}x)</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Money Speed */}
        {intelligence && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="speedometer" size={24} color="#f59e0b" />
              <Text style={styles.cardTitle}>Money Speed</Text>
            </View>
            <Text style={styles.speedMessage}>{intelligence.speed_message}</Text>
            {intelligence.days_to_empty < 999 && (
              <Text style={styles.daysEmpty}>
                {intelligence.days_to_empty.toFixed(0)} days until empty at this pace
              </Text>
            )}
          </View>
        )}

        {/* Money Age */}
        {intelligence && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="hourglass" size={24} color="#6366f1" />
              <Text style={styles.cardTitle}>Money Age</Text>
            </View>
            <Text style={styles.ageValue}>{intelligence.money_age_days.toFixed(0)} days</Text>
            <Text style={styles.ageMessage}>{intelligence.money_age_message}</Text>
          </View>
        )}

        {/* Waste vs Value Split */}
        {intelligence && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="pie-chart" size={24} color="#10b981" />
              <Text style={styles.cardTitle}>Waste vs Value Split</Text>
            </View>
            <View style={styles.splitContainer}>
              <View style={styles.splitItem}>
                <Text style={styles.splitLabel}>Zarurat (Needs)</Text>
                <Text style={styles.splitAmount}>₹{intelligence.waste_split?.amounts?.zarurat?.toFixed(0) || 0}</Text>
                <Text style={styles.splitPercent}>{intelligence.waste_split?.percentages?.zarurat?.toFixed(0) || 0}%</Text>
              </View>
              <View style={styles.splitItem}>
                <Text style={styles.splitLabel}>Value</Text>
                <Text style={[styles.splitAmount, { color: '#10b981' }]}>₹{intelligence.waste_split?.amounts?.value?.toFixed(0) || 0}</Text>
                <Text style={styles.splitPercent}>{intelligence.waste_split?.percentages?.value?.toFixed(0) || 0}%</Text>
              </View>
              <View style={styles.splitItem}>
                <Text style={styles.splitLabel}>Waste</Text>
                <Text style={[styles.splitAmount, { color: '#ef4444' }]}>₹{intelligence.waste_split?.amounts?.waste?.toFixed(0) || 0}</Text>
                <Text style={styles.splitPercent}>{intelligence.waste_split?.percentages?.waste?.toFixed(0) || 0}%</Text>
              </View>
            </View>
          </View>
        )}

        {/* Best/Worst Day */}
        {intelligence && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="calendar" size={24} color="#8b5cf6" />
              <Text style={styles.cardTitle}>Best & Worst Days</Text>
            </View>
            <View style={styles.daysContainer}>
              <View style={styles.dayItem}>
                <Ionicons name="thumbs-up" size={20} color="#10b981" />
                <Text style={styles.dayLabel}>Best Day</Text>
                <Text style={styles.dayDate}>{intelligence.best_day?.date || 'N/A'}</Text>
                <Text style={[styles.dayAmount, { color: '#10b981' }]}>₹{intelligence.best_day?.amount?.toFixed(0) || 0}</Text>
              </View>
              <View style={styles.dayItem}>
                <Ionicons name="thumbs-down" size={20} color="#ef4444" />
                <Text style={styles.dayLabel}>Worst Day</Text>
                <Text style={styles.dayDate}>{intelligence.worst_day?.date || 'N/A'}</Text>
                <Text style={[styles.dayAmount, { color: '#ef4444' }]}>₹{intelligence.worst_day?.amount?.toFixed(0) || 0}</Text>
              </View>
            </View>
          </View>
        )}

        {/* First Loss Today */}
        {intelligence?.first_loss_today?.exists && (
          <View style={[styles.card, styles.firstLossCard]}>
            <View style={styles.cardHeader}>
              <Ionicons name="warning" size={24} color="#f59e0b" />
              <Text style={styles.cardTitle}>First Loss Effect</Text>
            </View>
            <Text style={styles.firstLossMessage}>{intelligence.first_loss_today.message}</Text>
          </View>
        )}

        {/* Future Snapshot */}
        {intelligence && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="telescope" size={24} color="#6366f1" />
              <Text style={styles.cardTitle}>Future Snapshot</Text>
            </View>
            <Text style={styles.futureMessage}>{intelligence.future_snapshot}</Text>
          </View>
        )}

        {/* Borrow & Lend Status */}
        <TouchableOpacity style={styles.card} onPress={() => router.push('/borrow-lend')}>
          <View style={styles.cardHeader}>
            <Ionicons name="swap-horizontal" size={24} color="#10b981" />
            <Text style={styles.cardTitle}>Borrow & Lend</Text>
            <Ionicons name="chevron-forward" size={20} color="#6b7280" />
          </View>
          {borrowLend && (
            <View style={styles.borrowLendSummary}>
              <View style={styles.blItem}>
                <Text style={styles.blLabel}>To Receive</Text>
                <Text style={[styles.blAmount, { color: '#10b981' }]}>₹{borrowLend.to_receive?.toLocaleString('en-IN') || 0}</Text>
              </View>
              <View style={styles.blItem}>
                <Text style={styles.blLabel}>To Pay</Text>
                <Text style={[styles.blAmount, { color: '#ef4444' }]}>₹{borrowLend.to_pay?.toLocaleString('en-IN') || 0}</Text>
              </View>
            </View>
          )}
        </TouchableOpacity>

        {/* Money Story */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="book" size={24} color="#f59e0b" />
            <Text style={styles.cardTitle}>Monthly Money Story</Text>
          </View>
          {story ? (
            <Text style={styles.storyText}>{story}</Text>
          ) : (
            <TouchableOpacity style={styles.storyButton} onPress={loadStory} disabled={loadingStory}>
              {loadingStory ? (
                <ActivityIndicator color="#6366f1" />
              ) : (
                <>
                  <Ionicons name="sparkles" size={20} color="#6366f1" />
                  <Text style={styles.storyButtonText}>Generate AI Story</Text>
                </>
              )}
            </TouchableOpacity>
          )}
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
  card: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#1a1a2e',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  cardTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  leakAmount: {
    color: '#ef4444',
    fontSize: 28,
    fontWeight: 'bold',
  },
  leakMessage: {
    color: '#9ca3af',
    fontSize: 14,
    marginTop: 4,
  },
  leakItems: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#374151',
    paddingTop: 12,
  },
  leakItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  leakItemName: {
    color: '#e5e7eb',
    fontSize: 14,
  },
  leakItemAmount: {
    color: '#9ca3af',
    fontSize: 14,
  },
  speedMessage: {
    color: '#f59e0b',
    fontSize: 18,
    fontWeight: '600',
  },
  daysEmpty: {
    color: '#9ca3af',
    fontSize: 14,
    marginTop: 4,
  },
  ageValue: {
    color: '#6366f1',
    fontSize: 32,
    fontWeight: 'bold',
  },
  ageMessage: {
    color: '#9ca3af',
    fontSize: 14,
    marginTop: 4,
  },
  splitContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  splitItem: {
    alignItems: 'center',
    flex: 1,
  },
  splitLabel: {
    color: '#9ca3af',
    fontSize: 12,
    marginBottom: 4,
  },
  splitAmount: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  splitPercent: {
    color: '#6b7280',
    fontSize: 12,
    marginTop: 2,
  },
  daysContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  dayItem: {
    alignItems: 'center',
  },
  dayLabel: {
    color: '#9ca3af',
    fontSize: 12,
    marginTop: 4,
  },
  dayDate: {
    color: '#e5e7eb',
    fontSize: 14,
    marginTop: 2,
  },
  dayAmount: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 4,
  },
  firstLossCard: {
    borderColor: '#f59e0b',
    borderWidth: 1,
  },
  firstLossMessage: {
    color: '#f59e0b',
    fontSize: 16,
  },
  futureMessage: {
    color: '#e5e7eb',
    fontSize: 16,
    lineHeight: 24,
  },
  borrowLendSummary: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  blItem: {
    alignItems: 'center',
  },
  blLabel: {
    color: '#9ca3af',
    fontSize: 12,
  },
  blAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 4,
  },
  storyText: {
    color: '#e5e7eb',
    fontSize: 16,
    lineHeight: 24,
  },
  storyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#374151',
  },
  storyButtonText: {
    color: '#6366f1',
    fontSize: 14,
    fontWeight: '500',
  },
  bottomPadding: {
    height: 40,
  },
});
