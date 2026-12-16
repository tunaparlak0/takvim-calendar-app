import type { ClubKey } from '@shared/contract';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CLUB_KEYS, CLUBS } from '@/domain/teams';
import { useThemeColors } from '@/theme/colors';

interface Props {
  /** undefined while nothing is chosen yet. */
  value: ClubKey | null | undefined;
  onChange(value: ClubKey | null): void;
  allowNone?: boolean;
  noneLabel?: string;
  disabled?: boolean;
}

/** One club at a time, shown by name and colours only. */
export function TeamPicker({ value, onChange, allowNone = false, noneLabel = 'Takım yok', disabled = false }: Props) {
  const c = useThemeColors();
  const options: (ClubKey | null)[] = allowNone ? [...CLUB_KEYS, null] : [...CLUB_KEYS];

  return (
    <View style={[styles.group, { backgroundColor: c.card, opacity: disabled ? 0.45 : 1 }]}>
      {options.map((key, i) => {
        const selected = value === key;
        const label = key ? CLUBS[key].name : noneLabel;
        return (
          <Pressable
            key={key ?? 'none'}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(key)}
            style={[styles.row, i < options.length - 1 && { borderBottomColor: c.border, borderBottomWidth: StyleSheet.hairlineWidth }]}>
            {key ? (
              <View style={[styles.crest, { borderColor: c.border }]}>
                <View style={[styles.half, { backgroundColor: CLUBS[key].colors[0] }]} />
                <View style={[styles.half, { backgroundColor: CLUBS[key].colors[1] }]} />
              </View>
            ) : (
              <View style={[styles.crest, { borderColor: c.border, backgroundColor: c.chip }]} />
            )}
            <Text style={[styles.label, { color: c.text }]}>{label}</Text>
            <View
              style={[
                styles.radio,
                { borderColor: selected ? (key ? CLUBS[key].colors[0] : c.text) : c.faint },
                selected && styles.radioOn,
              ]}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { borderRadius: 14, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 13 },
  crest: { width: 26, height: 26, borderRadius: 13, overflow: 'hidden', flexDirection: 'row', borderWidth: StyleSheet.hairlineWidth },
  half: { flex: 1 },
  label: { flex: 1, fontSize: 16, fontWeight: '600' },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2 },
  radioOn: { borderWidth: 6 },
});
