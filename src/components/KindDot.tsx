import { StyleSheet, View } from 'react-native';
import type { OccurrenceKind } from '@/domain/types';
import { KIND_COLORS } from '@/theme/colors';

/** Up to three coloured dots for the kinds of events on a day. */
export function KindDots({ kinds }: { kinds: OccurrenceKind[] }) {
  const unique = [...new Set(kinds.map((k) => KIND_COLORS[k]))].slice(0, 3);
  return (
    <View style={styles.row}>
      {unique.map((color) => (
        <View key={color} style={[styles.dot, { backgroundColor: color }]} />
      ))}
    </View>
  );
}

export function KindDot({ kind }: { kind: OccurrenceKind }) {
  return <View style={[styles.dot, { backgroundColor: KIND_COLORS[kind] }]} />;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 3, height: 6, justifyContent: 'center', marginTop: 3 },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
