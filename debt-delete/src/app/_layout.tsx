import * as SplashScreen from 'expo-splash-screen';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import React, { useEffect } from 'react';
import { CelebrationHost } from '../components/Celebration';
import { StoreProvider, useStore } from '../state/store';
import { ThemeProvider, useTheme } from '../theme/ThemeProvider';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  return (
    <StoreProvider>
      <ThemedApp />
    </StoreProvider>
  );
}

function ThemedApp() {
  const { data, hydrated } = useStore();

  useEffect(() => {
    if (hydrated) SplashScreen.hideAsync().catch(() => {});
  }, [hydrated]);

  if (!hydrated) return null;

  return (
    <ThemeProvider mode={data.strategy}>
      <Navigation onboarded={data.onboarded} />
    </ThemeProvider>
  );
}

function Navigation({ onboarded }: { onboarded: boolean }) {
  const theme = useTheme();
  const { colors } = theme;

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background).catch(() => {});
  }, [colors.background]);

  return (
    <>
      <StatusBar style={theme.dark ? 'light' : 'dark'} animated />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.primary,
          headerTitleStyle: { color: colors.text, fontWeight: '700' },
          headerShadowVisible: false,
        }}
      >
        <Stack.Protected guard={!onboarded}>
          <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
        </Stack.Protected>
        <Stack.Protected guard={onboarded}>
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
          <Stack.Screen name="debt-form" options={{ presentation: 'modal', headerShown: true, title: 'Debt' }} />
          <Stack.Screen
            name="log-payment"
            options={{ presentation: 'modal', headerShown: true, title: 'Log a payment' }}
          />
        </Stack.Protected>
      </Stack>
      <CelebrationHost />
    </>
  );
}
