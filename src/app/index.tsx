import { router } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EventCard } from '@/components/EventCard';
import { NextMatchCard } from '@/components/NextMatchCard';
import { Section } from '@/components/Section';
import { WeekStrip } from '@/components/WeekStrip';
import { addDays, formatLongDate, formatShortDate, localTime, startOfWeek, toLocalDate } from '@/domain/dates';
import { badgeLabel, isBadgeActive } from '@/domain/fixtureDiff';
import { buildHomeSections } from '@/domain/home';
import { teamColors } from '@/domain/teams';
import type { Occurrence, OccurrenceKind } from '@/domain/types';
import { useAppData } from '@/state/AppDataProvider';
import { hrefFor } from '@/state/navigation';
import { useThemeColors } from '@/theme/colors';

/** How far ahead the next match is looked for (winter breaks included). */
const MATCH_LOOKAHEAD_DAYS = 180;
const STALE_MS = 24 * 60 * 60 * 1000;

export default function Home() {
  const c = useThemeColors();
  const { occurrencesBetween, badges, lastSync, syncing, refresh } = useAppData();
  const now = new Date();
  const today = toLocalDate(now);

  const occurrences = occurrencesBetween(startOfWeek(today), addDays(today, MATCH_LOOKAHEAD_DAYS));
  const sections = buildHomeSections(occurrences, now);

  const kindsByDate: Record<string, OccurrenceKind[]> = {};
  for (const o of occurrences) (kindsByDate[o.date] ??= []).push(o.kind);

  const badgeFor = (o: Occurrence) => {
    const b = o.kind === 'match' ? badges[o.sourceId] : undefined;
    return b && isBadgeActive(b.changedAt, now) ? badgeLabel(b.kind) : null;
  };

  const card = (o: Occurrence, showDate = true) => (
    <EventCard
      key={o.id}
      occurrence={o}
      today={today}
      badge={badgeFor(o)}
      showDate={showDate}
      onPress={() => router.push(hrefFor(o))}
    />
  );

  const stale = lastSync !== null && now.getTime() - Date.parse(lastSync) > STALE_MS;
  const lastSyncDate = lastSync ? new Date(lastSync) : null;

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: c.background }]} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={syncing} onRefresh={refresh} />}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={[styles.date, { color: c.muted }]}>{formatLongDate(today)}</Text>
            <Text style={[styles.title, { color: c.text }]}>Bugün</Text>
          </View>
          <View style={styles.headerButtons}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ayarlar"
              onPress={() => router.push('/settings')}
              style={[styles.iconButton, { backgroundColor: c.chip }]}>
              <Text style={[styles.iconButtonText, { color: c.text }]}>⚙︎</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/calendar')}
              style={[styles.calendarButton, { backgroundColor: c.text }]}>
              <Text style={[styles.calendarButtonText, { color: c.background }]}>📅 Takvim</Text>
            </Pressable>
          </View>
        </View>

        <WeekStrip
          weekOf={today}
          today={today}
          kindsByDate={kindsByDate}
          onPressDay={(day) => router.push({ pathname: '/calendar', params: { day } })}
        />

        {sections.today.length > 0 ? (
          <View style={styles.list}>{sections.today.map((o) => card(o, false))}</View>
        ) : (
          <Text style={[styles.empty, { color: c.muted }]}>Bugün bir şey yok</Text>
        )}

        {sections.nextMatch ? (
          <Section title="Sıradaki maç">
            <NextMatchCard
              occurrence={sections.nextMatch}
              today={today}
              colors={teamColors(sections.nextMatch.match!.team)}
              badge={badgeFor(sections.nextMatch)}
              onPress={() => router.push(hrefFor(sections.nextMatch!))}
            />
          </Section>
        ) : null}

        {sections.thisWeek.length > 0 ? (
          <Section title="Bu hafta">
            <View style={styles.list}>{sections.thisWeek.map((o) => card(o))}</View>
          </Section>
        ) : null}

        {sections.upcomingImportant.length > 0 ? (
          <Section title="Yaklaşan önemli">
            <View style={styles.list}>{sections.upcomingImportant.map((o) => card(o))}</View>
          </Section>
        ) : null}

        {stale && lastSyncDate ? (
          <Text style={[styles.stale, { color: c.faint }]}>
            Son güncelleme: {formatShortDate(toLocalDate(lastSyncDate))} {localTime(lastSyncDate)}
          </Text>
        ) : null}
      </ScrollView>

      {/* The lane keeps the button at the content column's edge on wide screens. */}
      <View style={styles.fabLane}>
        <View style={styles.fabColumn}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Etkinlik ekle"
            onPress={() => router.push('/events/new')}
            style={[styles.fab, { backgroundColor: c.text }]}>
            <Text style={[styles.fabText, { color: c.background }]}>+</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, paddingBottom: 96, gap: 14, maxWidth: 640, width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, paddingTop: 4 },
  headerText: { flexShrink: 1 },
  date: { fontSize: 12.5, letterSpacing: 0.4, textTransform: 'uppercase' },
  title: { fontSize: 30, fontWeight: '800', marginTop: 2 },
  headerButtons: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  iconButton: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  iconButtonText: { fontSize: 18 },
  calendarButton: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 99 },
  calendarButtonText: { fontSize: 14, fontWeight: '700' },
  list: { gap: 8 },
  empty: { fontSize: 14, marginHorizontal: 4 },
  stale: { fontSize: 12, textAlign: 'center' },
  fabLane: { position: 'absolute', left: 0, right: 0, bottom: 28, alignItems: 'center', pointerEvents: 'box-none' },
  fabColumn: { width: '100%', maxWidth: 640, alignItems: 'flex-end', paddingHorizontal: 20, pointerEvents: 'box-none' },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  fabText: { fontSize: 30, fontWeight: '400', marginTop: -2 },
});
