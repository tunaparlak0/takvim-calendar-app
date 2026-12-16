import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useThemeColors } from '@/theme/colors';

/** A white rounded group of rows, as in iOS settings. */
export function Group({ children }: { children: ReactNode }) {
  const c = useThemeColors();
  return <View style={[styles.group, { backgroundColor: c.card }]}>{children}</View>;
}

export function Row({ children, last = false }: { children: ReactNode; last?: boolean }) {
  const c = useThemeColors();
  return (
    <View style={[styles.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border }]}>
      {children}
    </View>
  );
}

interface SwitchRowProps {
  label: string;
  hint?: string;
  value: boolean;
  onChange(value: boolean): void;
  disabled?: boolean;
  last?: boolean;
}

export function SwitchRow({ label, hint, value, onChange, disabled = false, last = false }: SwitchRowProps) {
  const c = useThemeColors();
  return (
    <Row last={last}>
      <View style={[styles.text, disabled && styles.disabled]}>
        <Text style={[styles.label, { color: c.text }]}>{label}</Text>
        {hint ? <Text style={[styles.hint, { color: c.muted }]}>{hint}</Text> : null}
      </View>
      <Switch value={value} onValueChange={onChange} disabled={disabled} accessibilityLabel={label} />
    </Row>
  );
}

interface SegmentedProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange(value: T): void;
}

export function Segmented<T extends string>({ options, value, onChange }: SegmentedProps<T>) {
  const c = useThemeColors();
  return (
    <View style={[styles.segmented, { backgroundColor: c.chip }]}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(o.value)}
            style={[styles.segment, active && { backgroundColor: c.card }]}>
            <Text style={[styles.segmentText, { color: active ? c.text : c.muted }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SectionLabel({ children }: { children: string }) {
  const c = useThemeColors();
  return <Text style={[styles.sectionLabel, { color: c.faint }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  group: { borderRadius: 14, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, minHeight: 50 },
  text: { flex: 1 },
  disabled: { opacity: 0.45 },
  label: { fontSize: 15.5, fontWeight: '600' },
  hint: { fontSize: 12.5, marginTop: 2 },
  segmented: { flexDirection: 'row', borderRadius: 10, padding: 3 },
  segment: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 8 },
  segmentText: { fontSize: 14, fontWeight: '600' },
  sectionLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', marginHorizontal: 4, marginTop: 6 },
});
