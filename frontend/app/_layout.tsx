import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../src/context/AuthContext';
import React from 'react';

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#0a0a0f' },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="add-transaction" options={{ presentation: 'modal' }} />
        <Stack.Screen name="borrow-lend" options={{ presentation: 'modal' }} />
        <Stack.Screen name="khata" options={{ presentation: 'modal' }} />
        <Stack.Screen name="split-expense" options={{ presentation: 'modal' }} />
        <Stack.Screen name="shared-wallet" options={{ presentation: 'modal' }} />
        <Stack.Screen name="goals" options={{ presentation: 'modal' }} />
        <Stack.Screen name="loans" options={{ presentation: 'modal' }} />
        <Stack.Screen name="expense-targets" options={{ presentation: 'modal' }} />
        <Stack.Screen name="settings" />
        <Stack.Screen name="money-pause" options={{ presentation: 'modal' }} />
      </Stack>
    </AuthProvider>
  );
}
