import { Pressable, StyleSheet, Text, View } from 'react-native';
import { addDays, parseLocalDate, startOfWeek, WEEKDAY_SHORT, type LocalDate } from '@/domain/dates';
import type { OccurrenceKind } from '@/domain/types';
import { useThemeColors } from '@/theme/colors';
import { KindDots } from './KindDot';

interface Props {
  weekOf: LocalDate;
  today: LocalDate;
  kindsByDate: Record<LocalDate, OccurrenceKind[]>;
  onPressDay(date: LocalDate): void;
}

export function WeekStrip({ weekOf, today, kindsByDate, onPressDay }: Props) {
  const c = useThemeColors();
  const monday = startOfWeek(weekOf);
  const days = WEEKDAY_SHORT.map((label, i) => ({ label, date: addDays(monday, i) }));

  return (
    <View style={[styles.strip, { backgroundColor: c.card }]}>
      {days.map(({ label, date }) => {
        const isToday = date === today;
        return (
          <Pressable
            key={date}
            accessibilityRole="button"
            accessibilityLabel={`${label} ${parseLocalDate(date).day}`}
            onPress={() => onPressDay(date)}
            style={[styles.day, isToday && { backgroundColor: c.text }]}>
            <Text style={[styles.weekday, { color: isToday ? c.background : c.faint }]}>{label}</Text>
            <Text style={[styles.number, { color: isToday ? c.background : c.text }]}>{parseLocalDate(date).day}</Text>
            <KindDots kinds={kindsByDate[date] ?? []} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: 'row', justifyContent: 'space-between', borderRadius: 14, padding: 6 },
  day: { flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: 10 },
  weekday: { fontSize: 11 },
  number: { fontSize: 16, fontWeight: '700', marginTop: 1 },
});
