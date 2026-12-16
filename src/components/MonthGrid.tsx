import { Pressable, StyleSheet, Text, View } from 'react-native';
import { monthGrid, parseLocalDate, WEEKDAY_SHORT, type LocalDate } from '@/domain/dates';
import type { OccurrenceKind } from '@/domain/types';
import { useThemeColors } from '@/theme/colors';
import { KindDots } from './KindDot';

interface Props {
  year: number;
  /** 1–12 */
  month: number;
  today: LocalDate;
  selected: LocalDate;
  accent: string;
  kindsByDate: Record<LocalDate, OccurrenceKind[]>;
  onSelect(date: LocalDate): void;
}

export function MonthGrid({ year, month, today, selected, accent, kindsByDate, onSelect }: Props) {
  const c = useThemeColors();
  return (
    <View style={[styles.grid, { backgroundColor: c.card }]}>
      <View style={styles.week}>
        {WEEKDAY_SHORT.map((d) => (
          <Text key={d} style={[styles.weekday, { color: c.faint }]}>
            {d}
          </Text>
        ))}
      </View>
      {monthGrid(year, month).map((week, i) => (
        <View key={i} style={styles.week}>
          {week.map((date, j) => {
            if (!date) return <View key={j} style={styles.cell} />;
            const isToday = date === today;
            const isSelected = date === selected;
            return (
              <Pressable
                key={date}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={date}
                onPress={() => onSelect(date)}
                style={[
                  styles.cell,
                  isToday && { backgroundColor: c.text },
                  isSelected && { borderColor: accent, borderWidth: 2 },
                ]}>
                <Text
                  style={[
                    styles.number,
                    { color: isToday ? c.background : c.text },
                    date < today && !isToday && styles.past,
                  ]}>
                  {parseLocalDate(date).day}
                </Text>
                <KindDots kinds={kindsByDate[date] ?? []} />
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { borderRadius: 14, padding: 8, gap: 2 },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', fontSize: 11, paddingBottom: 4 },
  cell: { flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: 10, borderWidth: 2, borderColor: 'transparent' },
  number: { fontSize: 15, fontWeight: '600' },
  past: { opacity: 0.4 },
});
