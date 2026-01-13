import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  SafeAreaView,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/services/api';

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [flow, setFlow] = useState({ money_in: 0, money_out: 0, money_left: 0 });
  const [intelligence, setIntelligence] = useState<any>(null);
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('month');

  const loadData = async () => {
    if (!user) return;
    try {
      const [flowData, intelData] = await Promise.all([
        api.getMoneyFlow(user.id, period),
        api.getIntelligence(user.id),
      ]);
      setFlow(flowData);
      setIntelligence(intelData);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [user, period])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const getPressureColor = (level: string) => {
    switch (level) {
      case 'calm': return '#10b981';
      case 'medium': return '#f59e0b';
      case 'high': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const getWeatherIcon = (weather: string) => {
    switch (weather) {
      case 'sunny': return 'sunny';
      case 'cloudy': return 'partly-sunny';
      case 'storm': return 'thunderstorm';
      default: return 'cloudy';
    }
  };

  const getDirectionIcon = (direction: string) => {
    switch (direction) {
      case 'up': return 'trending-up';
      case 'down': return 'trending-down';
      default: return 'remove';
    }
  };

  if (user?.one_number_mode) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.oneNumberHeader}>
          <TouchableOpacity
            style={styles.oneNumberSettingsBtn}
            onPress={() => router.push('/settings')}
            activeOpacity={0.7}
          >
            <Ionicons name="settings-outline" size={28} color="#ffffff" />
          </TouchableOpacity>
        </View>
        <View style={styles.oneNumberContainer}>
          <Text style={styles.oneNumberLabel}>Money Left</Text>
          <Text style={[styles.oneNumberAmount, flow.money_left < 0 && styles.negativeAmount]}>
            {flow.money_left >= 0 ? '+' : ''}₹{Math.abs(flow.money_left).toLocaleString('en-IN')}
          </Text>
          <TouchableOpacity
            style={styles.addButtonLarge}
            onPress={() => router.push('/add-transaction')}
          >
            <Ionicons name="add" size={32} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6366f1" />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hello, {user?.name || 'User'}</Text>
            <Text style={styles.subtitle}>Your money flow</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/settings')}>
            <Ionicons name="settings-outline" size={24} color="#9ca3af" />
          </TouchableOpacity>
        </View>

        {/* Period Selector */}
        <View style={styles.periodSelector}>
          {(['day', 'week', 'month'] as const).map((p) => (
            <TouchableOpacity
              key={p}
              style={[styles.periodButton, period === p && styles.periodButtonActive]}
              onPress={() => setPeriod(p)}
            >
              <Text style={[styles.periodText, period === p && styles.periodTextActive]}>
                {p.charAt(0).toUpperCase() + p.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Money Flow Cards */}
        <View style={styles.flowContainer}>
          <View style={[styles.flowCard, styles.flowCardIn]}>
            <Ionicons name="arrow-down-circle" size={28} color="#10b981" />
            <Text style={styles.flowLabel}>Money In</Text>
            <Text style={styles.flowAmount}>₹{flow.money_in.toLocaleString('en-IN')}</Text>
          </View>
          
          <View style={[styles.flowCard, styles.flowCardOut]}>
            <Ionicons name="arrow-up-circle" size={28} color="#ef4444" />
            <Text style={styles.flowLabel}>Money Out</Text>
            <Text style={styles.flowAmount}>₹{flow.money_out.toLocaleString('en-IN')}</Text>
          </View>
        </View>

        {/* Money Left */}
        <View style={styles.moneyLeftCard}>
          <View style={styles.moneyLeftHeader}>
            <Ionicons name="wallet" size={28} color="#6366f1" />
            <Text style={styles.moneyLeftLabel}>Money Left</Text>
          </View>
          <Text style={[styles.moneyLeftAmount, flow.money_left < 0 && styles.negativeAmount]}>
            {flow.money_left >= 0 ? '' : '-'}₹{Math.abs(flow.money_left).toLocaleString('en-IN')}
          </Text>
        </View>

        {/* Feature Cards Grid */}
        <View style={styles.featureGrid}>
          <TouchableOpacity style={styles.featureCard} onPress={() => router.push('/khata')}>
            <View style={[styles.featureIconBg, { backgroundColor: '#f59e0b20' }]}>
              <Ionicons name="book" size={22} color="#f59e0b" />
            </View>
            <Text style={styles.featureTitle}>Khata</Text>
            <Text style={styles.featureSubtitle}>Interest ledger</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.featureCard} onPress={() => router.push('/expense-targets')}>
            <View style={[styles.featureIconBg, { backgroundColor: '#06b6d420' }]}>
              <Ionicons name="pie-chart" size={22} color="#06b6d4" />
            </View>
            <Text style={styles.featureTitle}>Budget</Text>
            <Text style={styles.featureSubtitle}>Set limits</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.featureCard} onPress={() => router.push('/split-expense')}>
            <View style={[styles.featureIconBg, { backgroundColor: '#6366f120' }]}>
              <Ionicons name="people" size={22} color="#6366f1" />
            </View>
            <Text style={styles.featureTitle}>Split</Text>
            <Text style={styles.featureSubtitle}>Share bills</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.featureCard} onPress={() => router.push('/shared-wallet')}>
            <View style={[styles.featureIconBg, { backgroundColor: '#8b5cf620' }]}>
              <Ionicons name="wallet" size={22} color="#8b5cf6" />
            </View>
            <Text style={styles.featureTitle}>Wallet</Text>
            <Text style={styles.featureSubtitle}>Pool money</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.featureCard} onPress={() => router.push('/goals')}>
            <View style={[styles.featureIconBg, { backgroundColor: '#10b98120' }]}>
              <Ionicons name="flag" size={22} color="#10b981" />
            </View>
            <Text style={styles.featureTitle}>Goals</Text>
            <Text style={styles.featureSubtitle}>Save target</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.featureCard} onPress={() => router.push('/loans')}>
            <View style={[styles.featureIconBg, { backgroundColor: '#ef444420' }]}>
              <Ionicons name="business" size={22} color="#ef4444" />
            </View>
            <Text style={styles.featureTitle}>Loans</Text>
            <Text style={styles.featureSubtitle}>EMI tracker</Text>
          </TouchableOpacity>
        </View>

        {/* Pressure Meter */}
        {intelligence && (
          <View style={styles.pressureCard}>
            <View style={styles.pressureHeader}>
              <Ionicons name="speedometer" size={24} color={getPressureColor(intelligence.pressure_level)} />
              <Text style={styles.pressureTitle}>Money Pressure</Text>
            </View>
            <View style={styles.pressureMeter}>
              <View
                style={[
                  styles.pressureIndicator,
                  {
                    backgroundColor: getPressureColor(intelligence.pressure_level),
                    width: intelligence.pressure_level === 'calm' ? '33%' : intelligence.pressure_level === 'medium' ? '66%' : '100%',
                  },
                ]}
              />
            </View>
            <Text style={[styles.pressureLevel, { color: getPressureColor(intelligence.pressure_level) }]}>
              {intelligence.pressure_level.toUpperCase()}
            </Text>
            <Text style={styles.pressureMessage}>{intelligence.pressure_message}</Text>
          </View>
        )}

        {/* Quick Stats */}
        {intelligence && (
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Ionicons name={getWeatherIcon(intelligence.weather) as any} size={24} color="#f59e0b" />
              <Text style={styles.statLabel}>{intelligence.weather}</Text>
            </View>
            <View style={styles.statCard}>
              <Ionicons name="thermometer" size={24} color={intelligence.temperature === 'hot' ? '#ef4444' : intelligence.temperature === 'warm' ? '#f59e0b' : '#10b981'} />
              <Text style={styles.statLabel}>{intelligence.temperature}</Text>
            </View>
            <View style={styles.statCard}>
              <Ionicons name={getDirectionIcon(intelligence.direction) as any} size={24} color={intelligence.direction === 'up' ? '#10b981' : intelligence.direction === 'down' ? '#ef4444' : '#6b7280'} />
              <Text style={styles.statLabel}>{intelligence.direction}</Text>
            </View>
          </View>
        )}

        {/* Daily Truth */}
        {intelligence && (
          <View style={styles.truthCard}>
            <Ionicons name="checkmark-circle" size={24} color="#6366f1" />
            <Text style={styles.truthText}>{intelligence.daily_truth}</Text>
          </View>
        )}

        {/* Control Score */}
        {intelligence && (
          <View style={styles.controlCard}>
            <Text style={styles.controlTitle}>Control Score</Text>
            <Text style={styles.controlScore}>{intelligence.control_score}</Text>
            <Text style={styles.controlMax}>/100</Text>
            <Text style={styles.controlMessage}>{intelligence.control_message}</Text>
          </View>
        )}

        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push('/add-transaction')}
      >
        <Ionicons name="add" size={28} color="#ffffff" />
      </TouchableOpacity>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 10,
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  subtitle: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 4,
  },
  periodSelector: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 8,
    marginBottom: 20,
  },
  periodButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#1a1a2e',
  },
  periodButtonActive: {
    backgroundColor: '#6366f1',
  },
  periodText: {
    color: '#9ca3af',
    fontSize: 14,
    fontWeight: '500',
  },
  periodTextActive: {
    color: '#ffffff',
  },
  flowContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 16,
  },
  flowCard: {
    flex: 1,
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  flowCardIn: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  flowCardOut: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  flowLabel: {
    color: '#9ca3af',
    fontSize: 14,
    marginTop: 8,
  },
  flowAmount: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 4,
  },
  moneyLeftCard: {
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 16,
    backgroundColor: '#1a1a2e',
    borderWidth: 1,
    borderColor: '#6366f1',
    marginBottom: 16,
  },
  moneyLeftHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  moneyLeftLabel: {
    color: '#9ca3af',
    fontSize: 16,
  },
  moneyLeftAmount: {
    color: '#ffffff',
    fontSize: 36,
    fontWeight: 'bold',
    marginTop: 8,
  },
  negativeAmount: {
    color: '#ef4444',
  },
  khataCard: {
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#1a1a2e',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
    marginBottom: 16,
  },
  khataHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  khataTitle: {
    color: '#f59e0b',
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
  },
  khataSubtitle: {
    color: '#9ca3af',
    fontSize: 13,
    marginTop: 6,
  },
  featureGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 16,
  },
  featureCard: {
    width: '47%',
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  featureTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
  },
  featureSubtitle: {
    color: '#6b7280',
    fontSize: 11,
    marginTop: 2,
  },
  pressureCard: {
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#1a1a2e',
    marginBottom: 16,
  },
  pressureHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  pressureTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  pressureMeter: {
    height: 8,
    backgroundColor: '#374151',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  pressureIndicator: {
    height: '100%',
    borderRadius: 4,
  },
  pressureLevel: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  pressureMessage: {
    color: '#9ca3af',
    fontSize: 14,
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#1a1a2e',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  statLabel: {
    color: '#9ca3af',
    fontSize: 12,
    marginTop: 8,
    textTransform: 'capitalize',
  },
  truthCard: {
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#1a1a2e',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  truthText: {
    color: '#e5e7eb',
    fontSize: 14,
    flex: 1,
  },
  controlCard: {
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 16,
    backgroundColor: '#1a1a2e',
    alignItems: 'center',
    marginBottom: 16,
  },
  controlTitle: {
    color: '#9ca3af',
    fontSize: 14,
    marginBottom: 8,
  },
  controlScore: {
    color: '#6366f1',
    fontSize: 48,
    fontWeight: 'bold',
  },
  controlMax: {
    color: '#6b7280',
    fontSize: 16,
    marginTop: -8,
  },
  controlMessage: {
    color: '#e5e7eb',
    fontSize: 14,
    marginTop: 8,
  },
  bottomPadding: {
    height: 100,
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#6366f1',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  oneNumberContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  oneNumberLabel: {
    color: '#9ca3af',
    fontSize: 18,
    marginBottom: 16,
  },
  oneNumberAmount: {
    color: '#ffffff',
    fontSize: 64,
    fontWeight: 'bold',
  },
  addButtonLarge: {
    marginTop: 40,
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#6366f1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  oneNumberHeader: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  oneNumberSettingsBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#1a1a2e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  oneNumberSettings: {
    position: 'absolute',
    top: 50,
    right: 20,
    padding: 8,
  },
});
