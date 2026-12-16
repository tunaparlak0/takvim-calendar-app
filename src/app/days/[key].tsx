import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { Group, Row, SwitchRow } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { formatShortDate, makeLocalDate, parseLocalDate, toLocalDate } from '@/domain/dates';
import { useAppData } from '@/state/AppDataProvider';
import { useThemeColors } from '@/theme/colors';

/** A holiday or well-known day; only its importance can change, for every year. */
export default function DayDetail() {
  const c = useThemeColors();
  const { key, date } = useLocalSearchParams<{ key: string; date?: string }>();
  const { occurrencesBetween, setDayImportance } = useAppData();
  const year = parseLocalDate(date ?? toLocalDate(new Date())).year;
  const days = occurrencesBetween(makeLocalDate(year, 1, 1), makeLocalDate(year, 12, 31)).filter((o) => o.sourceId === key);

  if (days.length === 0) {
    return (
      <Screen title="Gün">
        <Text style={{ color: c.muted }}>Bu gün bulunamadı.</Text>
      </Screen>
    );
  }

  const name = days[0].title.replace(/\s+\d+\.\s*Gün$/, '');
  const important = days[0].important;

  return (
    <Screen title={name}>
      <Text style={[styles.title, { color: c.text }]}>{name}</Text>
      <Group>
        {days.map((d, i) => (
          <Row key={d.id} last={i === days.length - 1}>
            <Text style={[styles.dayName, { color: c.text }]}>{d.title}</Text>
            <Text style={[styles.date, { color: c.muted }]}>
              {formatShortDate(d.date)}
              {d.subtitle ? ` · ${d.subtitle}` : ''}
            </Text>
          </Row>
        ))}
      </Group>
      <Group>
        <SwitchRow
          label="Önemli"
          hint="Her yıl için geçerli. Önemli günler için bildirim gelir."
          value={important}
          onChange={(value) => setDayImportance(key, value)}
          last
        />
      </Group>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800' },
  dayName: { flex: 1, fontSize: 15, fontWeight: '600' },
  date: { fontSize: 14 },
});
