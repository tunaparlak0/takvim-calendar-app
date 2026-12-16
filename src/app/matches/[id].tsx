import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Group, Row } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { formatShortDate } from '@/domain/dates';
import { badgeLabel, isBadgeActive } from '@/domain/fixtureDiff';
import { matchOccurrence } from '@/domain/occurrences';
import { teamColors } from '@/domain/teams';
import { useAppData } from '@/state/AppDataProvider';
import { textOn, useThemeColors } from '@/theme/colors';

const STATUS_TEXT = {
  scheduled: 'Oynanacak',
  live: 'Şu an oynanıyor',
  finished: 'Bitti',
  postponed: 'Ertelendi',
  cancelled: 'İptal edildi',
} as const;

export default function MatchDetail() {
  const c = useThemeColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { matches, badges } = useAppData();
  const match = matches.find((m) => m.id === id);

  if (!match) {
    return (
      <Screen title="Maç">
        <Text style={{ color: c.muted }}>Maç bulunamadı.</Text>
      </Screen>
    );
  }

  const o = matchOccurrence(match);
  const [primary, secondary] = teamColors(match.team);
  const ink = textOn(primary);
  const badge = badges[match.id];
  const badgeText = badge && isBadgeActive(badge.changedAt, new Date()) ? badgeLabel(badge.kind) : null;

  return (
    <Screen title={match.competitionName}>
      <View style={[styles.hero, { backgroundColor: primary, borderLeftColor: secondary }]}>
        <Text style={[styles.label, { color: ink }]}>{o.subtitle}</Text>
        <Text style={[styles.team, { color: ink }]}>{match.homeTeam}</Text>
        <Text style={[styles.score, { color: ink }]}>
          {match.status === 'finished' && match.score ? `${match.score.home} – ${match.score.away}` : '–'}
        </Text>
        <Text style={[styles.team, { color: ink }]}>{match.awayTeam}</Text>
        {badgeText ? <Text style={[styles.badge, { color: primary, backgroundColor: ink }]}>{badgeText}</Text> : null}
      </View>

      <Group>
        <Row>
          <Text style={[styles.rowLabel, { color: c.muted }]}>Tarih</Text>
          <Text style={[styles.value, { color: c.text }]}>{formatShortDate(o.date)}</Text>
        </Row>
        <Row>
          <Text style={[styles.rowLabel, { color: c.muted }]}>Saat</Text>
          <Text style={[styles.value, { color: c.text }]}>{o.time ?? 'Saat belli değil'}</Text>
        </Row>
        <Row>
          <Text style={[styles.rowLabel, { color: c.muted }]}>Durum</Text>
          <Text style={[styles.value, { color: c.text }]}>{STATUS_TEXT[match.status]}</Text>
        </Row>
        <Row last={!match.venue}>
          <Text style={[styles.rowLabel, { color: c.muted }]}>Saha</Text>
          <Text style={[styles.value, { color: c.text }]}>{match.isHome ? 'İç saha' : 'Deplasman'}</Text>
        </Row>
        {match.venue ? (
          <Row last>
            <Text style={[styles.rowLabel, { color: c.muted }]}>Stadyum</Text>
            <Text style={[styles.value, { color: c.text }]}>{match.venue}</Text>
          </Row>
        ) : null}
      </Group>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 16, padding: 18, alignItems: 'center', gap: 4, borderLeftWidth: 6 },
  label: { fontSize: 11.5, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase', opacity: 0.85, marginBottom: 6 },
  team: { fontSize: 20, fontWeight: '800', textAlign: 'center' },
  score: { fontSize: 30, fontWeight: '800', marginVertical: 2 },
  badge: { fontSize: 12, fontWeight: '700', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, overflow: 'hidden', marginTop: 8 },
  rowLabel: { width: 80, fontSize: 14 },
  value: { flex: 1, fontSize: 15, fontWeight: '600', textAlign: 'right' },
});
