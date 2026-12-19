import { Pressable, StyleSheet, Text, View } from 'react-native';
import { daysBetween, formatShortDate, type LocalDate } from '@/domain/dates';
import { countdownLabel } from '@/domain/text';
import { eventKindInfo } from '@/domain/eventKinds';
import type { Occurrence } from '@/domain/types';
import { KIND_COLORS, KIND_ICONS, useThemeColors } from '@/theme/colors';

interface Props {
  occurrence: Occurrence;
  today: LocalDate;
  badge?: string | null;
  /** Show the date under the title (off for lists of a single day). */
  showDate?: boolean;
  onPress?(): void;
}

function detailLine(o: Occurrence, showDate: boolean): string {
  const parts: string[] = [];
  if (showDate) parts.push(formatShortDate(o.date));
  if (o.kind === 'match' && o.match) {
    if (o.match.status === 'finished') {
      parts.push('Bitti');
    } else if (o.match.status === 'postponed') {
      parts.push('Ertelendi');
    } else if (o.match.status === 'cancelled') {
      parts.push('İptal edildi');
    } else {
      parts.push(o.time ?? 'Saat belli değil');
    }
    if (o.subtitle) parts.push(o.subtitle);
  } else {
    if (o.time) parts.push(o.time);
    if (o.age !== null) parts.push(`${o.age} yaşına giriyor`);
    if (o.subtitle) parts.push(o.subtitle);
  }
  return parts.join(' · ');
}

/** "Galatasaray 2 – 2 Çorum FK" for finished matches, the plain title otherwise. */
function titleOf(o: Occurrence): string {
  const m = o.match;
  if (m?.status === 'finished' && m.score) return `${m.homeTeam} ${m.score.home} – ${m.score.away} ${m.awayTeam}`;
  return o.title;
}

export function EventCard({ occurrence: o, today, badge = null, showDate = true, onPress }: Props) {
  const c = useThemeColors();
  const days = daysBetween(today, o.date);
  const icon = o.event
    ? eventKindInfo(o.event.kind).icon
    : o.kind === 'match' && o.match?.team === 'tr'
      ? '🇹🇷'
      : KIND_ICONS[o.kind];
  const detail = detailLine(o, showDate);
  const highlight = days === 0 && o.important;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, { backgroundColor: c.card, opacity: pressed ? 0.7 : 1 }]}>
      <View style={[styles.icon, { backgroundColor: `${KIND_COLORS[o.kind]}26` }]}>
        <Text style={styles.iconText}>{icon}</Text>
      </View>
      <View style={styles.body}>
        <Text numberOfLines={1} style={[styles.title, { color: c.text }]}>
          {titleOf(o)}
        </Text>
        {detail ? (
          <Text numberOfLines={1} style={[styles.detail, { color: c.muted }]}>
            {detail}
          </Text>
        ) : null}
        {badge ? <Text style={[styles.badge, { color: KIND_COLORS.match }]}>{badge}</Text> : null}
      </View>
      {days >= 0 ? (
        <Text style={[styles.chip, { backgroundColor: highlight ? '#A51C30' : c.chip, color: highlight ? '#FFFFFF' : c.muted }]}>
          {countdownLabel(days)}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 11 },
  icon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  iconText: { fontSize: 17 },
  body: { flex: 1, minWidth: 0 },
  title: { fontSize: 15, fontWeight: '600' },
  detail: { fontSize: 12.5, marginTop: 2 },
  badge: { fontSize: 12, fontWeight: '700', marginTop: 2 },
  chip: { fontSize: 11.5, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 99, overflow: 'hidden' },
});
