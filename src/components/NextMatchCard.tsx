import { Pressable, StyleSheet, Text, View } from 'react-native';
import { daysBetween, formatShortDate, type LocalDate } from '@/domain/dates';
import type { Occurrence } from '@/domain/types';
import { textOn } from '@/theme/colors';

interface Props {
  occurrence: Occurrence;
  today: LocalDate;
  colors: [string, string];
  badge?: string | null;
  onPress?(): void;
}

function countdown(o: Occurrence, today: LocalDate): string {
  if (o.match?.status === 'live') return 'Şu an oynanıyor';
  const days = daysBetween(today, o.date);
  if (days === 0) return o.time ? `Bugün ${o.time}` : 'Bugün';
  if (days === 1) return 'Yarın';
  return `${days} gün kaldı`;
}

/** The big card for the next match, in the team's colours (spec 3.2). */
export function NextMatchCard({ occurrence: o, today, colors, badge = null, onPress }: Props) {
  const [primary, secondary] = colors;
  const ink = textOn(primary);
  const m = o.match!;
  const meta = [formatShortDate(o.date), o.time ?? 'Saat belli değil', m.isHome ? 'İç saha' : 'Deplasman'].join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, { backgroundColor: primary, opacity: pressed ? 0.85 : 1 }]}>
      <View style={[styles.stripe, { backgroundColor: secondary }]} />
      <View style={styles.body}>
        <Text style={[styles.label, { color: ink }]}>{o.subtitle}</Text>
        <Text style={[styles.teams, { color: ink }]}>{o.title}</Text>
        <Text style={[styles.meta, { color: ink }]}>{meta}</Text>
        <View style={styles.row}>
          <Text style={[styles.chip, { color: ink, backgroundColor: `${ink}2E` }]}>{countdown(o, today)}</Text>
          {badge ? <Text style={[styles.chip, { color: primary, backgroundColor: ink }]}>{badge}</Text> : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', borderRadius: 16, overflow: 'hidden' },
  stripe: { width: 6 },
  body: { flex: 1, padding: 14, gap: 4 },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase', opacity: 0.85 },
  teams: { fontSize: 19, fontWeight: '800', marginTop: 2 },
  meta: { fontSize: 13, opacity: 0.9 },
  row: { flexDirection: 'row', gap: 8, marginTop: 8 },
  chip: { fontSize: 12, fontWeight: '700', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99, overflow: 'hidden' },
});
