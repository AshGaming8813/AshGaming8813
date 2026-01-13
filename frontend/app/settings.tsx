import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Alert,
  Switch,
  TextInput,
  Clipboard,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../src/context/AuthContext';
import { api } from '../src/services/api';

export default function Settings() {
  const router = useRouter();
  const { user, updateUser, logout } = useAuth();
  const [oneNumberMode, setOneNumberMode] = useState(user?.one_number_mode || false);
  const [monthlyIncome, setMonthlyIncome] = useState(user?.monthly_income?.toString() || '');
  const [language, setLanguage] = useState(user?.language || 'en');

  const handleToggleOneNumber = async (value: boolean) => {
    setOneNumberMode(value);
    try {
      await updateUser({ one_number_mode: value });
    } catch (error) {
      setOneNumberMode(!value);
      Alert.alert('Error', 'Failed to update setting');
    }
  };

  const handleLanguageChange = async (lang: string) => {
    setLanguage(lang);
    try {
      await updateUser({ language: lang });
      Alert.alert('Success', lang === 'hi' ? 'भाषा हिंदी में बदल गई' : 'Language changed to English');
    } catch (error) {
      setLanguage(language === 'en' ? 'hi' : 'en');
      Alert.alert('Error', 'Failed to update language');
    }
  };

  const handleSaveIncome = async () => {
    try {
      await updateUser({ monthly_income: parseFloat(monthlyIncome) || 0 });
      Alert.alert('Success', 'Monthly income updated');
    } catch (error) {
      Alert.alert('Error', 'Failed to update income');
    }
  };

  const handleReset = async (resetType: string) => {
    Alert.alert(
      `Reset ${resetType}`,
      `This will mark a fresh start for your ${resetType} tracking. Your history will be preserved.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          onPress: async () => {
            try {
              await api.resetMoney(user!.id, resetType);
              Alert.alert('Success', `${resetType} reset successful!`);
            } catch (error) {
              Alert.alert('Error', 'Reset failed');
            }
          },
        },
      ]
    );
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/(auth)/welcome');
          },
        },
      ]
    );
  };

  const copyUserId = () => {
    if (user?.id) {
      Clipboard.setString(user.id);
      Alert.alert('Copied', 'User ID copied to clipboard. Save it for login!');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.title}>Settings</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content}>
        {/* User Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <View style={styles.card}>
            <View style={styles.userInfo}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{user?.name?.[0]?.toUpperCase() || 'U'}</Text>
              </View>
              <View style={styles.userDetails}>
                <Text style={styles.userName}>{user?.name}</Text>
                <TouchableOpacity onPress={copyUserId} style={styles.userIdContainer}>
                  <Text style={styles.userId}>ID: {user?.id?.substring(0, 8)}...</Text>
                  <Ionicons name="copy-outline" size={14} color="#6b7280" />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>

        {/* Monthly Income */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Monthly Income</Text>
          <View style={styles.card}>
            <View style={styles.incomeRow}>
              <Text style={styles.incomeLabel}>₹</Text>
              <TextInput
                style={styles.incomeInput}
                value={monthlyIncome}
                onChangeText={setMonthlyIncome}
                keyboardType="numeric"
                placeholder="Enter monthly income"
                placeholderTextColor="#6b7280"
              />
              <TouchableOpacity style={styles.saveButton} onPress={handleSaveIncome}>
                <Text style={styles.saveButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Display Options */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Display</Text>
          <View style={styles.card}>
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>One-Number Mode</Text>
                <Text style={styles.settingHint}>Show only Money Left on home screen</Text>
              </View>
              <Switch
                value={oneNumberMode}
                onValueChange={handleToggleOneNumber}
                trackColor={{ false: '#374151', true: '#6366f1' }}
                thumbColor={oneNumberMode ? '#ffffff' : '#9ca3af'}
              />
            </View>
          </View>
        </View>

        {/* Language */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Language / भाषा</Text>
          <View style={styles.card}>
            <View style={styles.languageRow}>
              <TouchableOpacity
                style={[styles.languageButton, language === 'en' && styles.languageButtonActive]}
                onPress={() => handleLanguageChange('en')}
              >
                <Text style={[styles.languageText, language === 'en' && styles.languageTextActive]}>English</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.languageButton, language === 'hi' && styles.languageButtonActive]}
                onPress={() => handleLanguageChange('hi')}
              >
                <Text style={[styles.languageText, language === 'hi' && styles.languageTextActive]}>हिंदी</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Money Reset */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Money Reset</Text>
          <View style={styles.card}>
            <TouchableOpacity style={styles.resetButton} onPress={() => handleReset('day')}>
              <Ionicons name="today" size={20} color="#6366f1" />
              <Text style={styles.resetText}>Reset Day</Text>
              <Ionicons name="chevron-forward" size={20} color="#6b7280" />
            </TouchableOpacity>
            <View style={styles.divider} />
            <TouchableOpacity style={styles.resetButton} onPress={() => handleReset('week')}>
              <Ionicons name="calendar" size={20} color="#6366f1" />
              <Text style={styles.resetText}>Reset Week</Text>
              <Ionicons name="chevron-forward" size={20} color="#6b7280" />
            </TouchableOpacity>
            <View style={styles.divider} />
            <TouchableOpacity style={styles.resetButton} onPress={() => handleReset('month')}>
              <Ionicons name="calendar-outline" size={20} color="#6366f1" />
              <Text style={styles.resetText}>Reset Month</Text>
              <Ionicons name="chevron-forward" size={20} color="#6b7280" />
            </TouchableOpacity>
          </View>
          <Text style={styles.resetHint}>Reset marks a fresh start without deleting history</Text>
        </View>

        {/* About */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <View style={styles.card}>
            <View style={styles.aboutRow}>
              <Text style={styles.aboutLabel}>Version</Text>
              <Text style={styles.aboutValue}>1.0.0</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.aboutRow}>
              <Text style={styles.aboutLabel}>Money Flow</Text>
              <Text style={styles.aboutValue}>Money Awareness App</Text>
            </View>
          </View>
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out" size={20} color="#ef4444" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>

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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
  },
  content: {
    flex: 1,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#9ca3af',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  card: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#6366f1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  userDetails: {
    marginLeft: 12,
  },
  userName: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  userIdContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  userId: {
    color: '#6b7280',
    fontSize: 12,
  },
  incomeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  incomeLabel: {
    color: '#9ca3af',
    fontSize: 20,
    marginRight: 8,
  },
  incomeInput: {
    flex: 1,
    color: '#ffffff',
    fontSize: 18,
    padding: 8,
  },
  saveButton: {
    backgroundColor: '#6366f1',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  saveButtonText: {
    color: '#ffffff',
    fontWeight: '500',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  settingInfo: {
    flex: 1,
  },
  settingLabel: {
    color: '#ffffff',
    fontSize: 16,
  },
  settingHint: {
    color: '#6b7280',
    fontSize: 12,
    marginTop: 2,
  },
  languageRow: {
    flexDirection: 'row',
    gap: 12,
  },
  languageButton: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    backgroundColor: '#0a0a0f',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#374151',
  },
  languageButtonActive: {
    backgroundColor: '#6366f1',
    borderColor: '#6366f1',
  },
  languageText: {
    color: '#9ca3af',
    fontSize: 16,
    fontWeight: '500',
  },
  languageTextActive: {
    color: '#ffffff',
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  resetText: {
    color: '#ffffff',
    fontSize: 16,
    flex: 1,
    marginLeft: 12,
  },
  resetHint: {
    color: '#6b7280',
    fontSize: 12,
    marginTop: 8,
  },
  divider: {
    height: 1,
    backgroundColor: '#374151',
  },
  aboutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  aboutLabel: {
    color: '#9ca3af',
    fontSize: 14,
  },
  aboutValue: {
    color: '#ffffff',
    fontSize: 14,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  logoutText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '600',
  },
  bottomPadding: {
    height: 40,
  },
});
