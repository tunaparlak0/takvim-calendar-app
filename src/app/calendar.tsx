import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { PanResponder, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EventCard } from '@/components/EventCard';
import { KindDot } from '@/components/KindDot';
import { MonthGrid } from '@/components/MonthGrid';
import {
  daysInMonth,
  formatShortDate,
  isLocalDate,
  makeLocalDate,
  MONTH_NAMES,
  parseLocalDate,
  toLocalDate,
  type LocalDate,
} from '@/domain/dates';
import { badgeLabel, isBadgeActive } from '@/domain/fixtureDiff';
import { compareOccurrences } from '@/domain/home';
import type { OccurrenceKind } from '@/domain/types';
import { useAppData } from '@/state/AppDataProvider';
import { hrefFor } from '@/state/navigation';
import { accentFor, KIND_LABELS, useThemeColors } from '@/theme/colors';

const SWIPE_DISTANCE = 50;

export default function Calendar() {
  const c = useThemeColors();
  const { occurrencesBetween, settings, badges } = useAppData();
  const params = useLocalSearchParams<{ day?: string }>();
  const now = new Date();
  const today = toLocalDate(now);

  // The shown month always follows the selected day.
  const [selected, setSelected] = useState<LocalDate>(isLocalDate(params.day) ? params.day : today);
  const visible = parseLocalDate(selected);

  /** Moves to another month and selects today there, or else its first day. */
  const shiftMonth = (delta: number) =>
    setSelected((current) => {
      const { year, month } = parseLocalDate(current);
      const index = year * 12 + (month - 1) + delta;
      const next = { year: Math.floor(index / 12), month: (index % 12) + 1 };
      const now = toLocalDate(new Date());
      const t = parseLocalDate(now);
      return t.year === next.year && t.month === next.month ? now : makeLocalDate(next.year, next.month, 1);
    });

  // Created once; shiftMonth only uses the state setter, which is stable.
  const [swipe] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 20 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderRelease: (_, g) => {
        if (g.dx <= -SWIPE_DISTANCE) shiftMonth(1);
        else if (g.dx >= SWIPE_DISTANCE) shiftMonth(-1);
      },
    }),
  );

  const goToday = () => setSelected(today);

  const first = makeLocalDate(visible.year, visible.month, 1);
  const last = makeLocalDate(visible.year, visible.month, daysInMonth(visible.year, visible.month));
  const occurrences = occurrencesBetween(first, last);
  const kindsByDate: Record<string, OccurrenceKind[]> = {};
  for (const o of occurrences) (kindsByDate[o.date] ??= []).push(o.kind);
  const dayList = occurrences.filter((o) => o.date === selected).sort(compareOccurrences);
  const accent = accentFor(settings, c.scheme);

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: c.background }]} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topRow}>
          <Pressable accessibilityRole="button" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
            <Text style={[styles.link, { color: c.muted }]}>‹ Bugün</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={goToday} style={[styles.todayButton, { backgroundColor: c.chip }]}>
            <Text style={[styles.todayText, { color: c.text }]}>Bugüne dön</Text>
          </Pressable>
        </View>

        <View style={styles.monthRow}>
          <Pressable accessibilityRole="button" accessibilityLabel="Önceki ay" onPress={() => shiftMonth(-1)} hitSlop={12}>
            <Text style={[styles.arrow, { color: c.muted }]}>‹</Text>
          </Pressable>
          <Text style={[styles.month, { color: c.text }]}>
            {MONTH_NAMES[visible.month - 1]} {visible.year}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Sonraki ay" onPress={() => shiftMonth(1)} hitSlop={12}>
            <Text style={[styles.arrow, { color: c.muted }]}>›</Text>
          </Pressable>
        </View>

        <View {...swipe.panHandlers}>
          <MonthGrid
            year={visible.year}
            month={visible.month}
            today={today}
            selected={selected}
            accent={accent}
            kindsByDate={kindsByDate}
            onSelect={setSelected}
          />
        </View>

        <View style={styles.legend}>
          {KIND_LABELS.filter(({ kind }) => kind !== 'match' || settings.matchesEnabled).map(({ kind, label }) => (
            <View key={kind} style={styles.legendItem}>
              <KindDot kind={kind} />
              <Text style={[styles.legendText, { color: c.muted }]}>{label}</Text>
            </View>
          ))}
        </View>

        <Text style={[styles.dayTitle, { color: c.faint }]}>{formatShortDate(selected)}</Text>
        {dayList.length === 0 ? (
          <Text style={[styles.empty, { color: c.muted }]}>Bu gün için bir şey yok</Text>
        ) : (
          <View style={styles.list}>
            {dayList.map((o) => {
              const b = o.kind === 'match' ? badges[o.sourceId] : undefined;
              return (
                <EventCard
                  key={o.id}
                  occurrence={o}
                  today={today}
                  showDate={false}
                  badge={b && isBadgeActive(b.changedAt, now) ? badgeLabel(b.kind) : null}
                  onPress={() => router.push(hrefFor(o))}
                />
              );
            })}
          </View>
        )}

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/events/new', params: { date: selected } })}
          style={({ pressed }) => [styles.addButton, { borderColor: c.border, opacity: pressed ? 0.6 : 1 }]}>
          <Text style={[styles.addText, { color: c.text }]}>+ Bu güne etkinlik ekle</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, paddingBottom: 40, gap: 12, maxWidth: 640, width: '100%', alignSelf: 'center' },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  link: { fontSize: 15 },
  todayButton: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99 },
  todayText: { fontSize: 13, fontWeight: '600' },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 },
  arrow: { fontSize: 28, paddingHorizontal: 8 },
  month: { fontSize: 22, fontWeight: '800' },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 14, flexWrap: 'wrap' },
  addButton: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  addText: { fontSize: 15, fontWeight: '600' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendText: { fontSize: 12 },
  dayTitle: { fontSize: 12, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', marginTop: 4, marginHorizontal: 4 },
  empty: { fontSize: 14, marginHorizontal: 4 },
  list: { gap: 8 },
});
