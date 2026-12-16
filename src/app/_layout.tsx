// Defines the background sync task at module scope, as expo-task-manager requires.
import '@/services/backgroundSync';

import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { DB_NAME, migrateDb } from '@/data/db';
import { AppDataProvider, useAppData } from '@/state/AppDataProvider';
import { useThemeColors } from '@/theme/colors';

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName={DB_NAME} onInit={migrateDb}>
      <AppDataProvider>
        <RootNavigator />
      </AppDataProvider>
    </SQLiteProvider>
  );
}

function RootNavigator() {
  const { ready, settings } = useAppData();
  const c = useThemeColors();
  if (!ready) return null;

  return (
    <>
      <StatusBar style={c.scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: c.background },
          headerStyle: { backgroundColor: c.background },
          headerTintColor: c.text,
          headerShadowVisible: false,
          headerBackTitle: 'Geri',
        }}>
        <Stack.Protected guard={settings.onboardingDone}>
          <Stack.Screen name="index" />
        </Stack.Protected>
        <Stack.Protected guard={!settings.onboardingDone}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
      </Stack>
    </>
  );
}
