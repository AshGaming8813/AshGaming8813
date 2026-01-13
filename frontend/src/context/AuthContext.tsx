import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../services/api';

interface User {
  id: string;
  name: string;
  monthly_income: number;
  one_number_mode: boolean;
  language: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (userId: string, pin: string) => Promise<void>;
  register: (name: string, pin: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (settings: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const storedUser = await AsyncStorage.getItem('user');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    } catch (error) {
      console.error('Error loading user:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (userId: string, pin: string) => {
    const response = await api.login(userId, pin);
    setUser(response);
    await AsyncStorage.setItem('user', JSON.stringify(response));
  };

  const register = async (name: string, pin: string) => {
    const response = await api.register(name, pin);
    setUser(response);
    await AsyncStorage.setItem('user', JSON.stringify(response));
  };

  const logout = async () => {
    setUser(null);
    await AsyncStorage.removeItem('user');
  };

  const updateUser = async (settings: Partial<User>) => {
    if (!user) return;
    const response = await api.updateSettings(user.id, settings);
    setUser(response);
    await AsyncStorage.setItem('user', JSON.stringify(response));
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
