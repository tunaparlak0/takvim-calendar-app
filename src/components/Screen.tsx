import { Stack } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useThemeColors } from '@/theme/colors';

/** A scrolling screen with the native header showing `title`. */
export function Screen({ title, children }: { title: string; children: ReactNode }) {
  const c = useThemeColors();
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title }} />
      <ScrollView
        style={{ backgroundColor: c.background }}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 48, gap: 12, maxWidth: 640, width: '100%', alignSelf: 'center' },
});
