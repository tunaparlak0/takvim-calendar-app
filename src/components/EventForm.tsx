import { randomUUID } from 'expo-crypto';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MONTH_NAMES } from '@/domain/dates';
import { validateUserEvent } from '@/domain/eventValidation';
import type { UserEvent } from '@/domain/types';
import { useThemeColors } from '@/theme/colors';
import { Group, Row, Segmented, SectionLabel, SwitchRow } from './Field';

interface Props {
  initial: UserEvent | null;
  onSubmit(e: UserEvent): Promise<void>;
}

const toInt = (text: string): number | null => (/^\d+$/.test(text.trim()) ? Number(text.trim()) : null);

export function EventForm({ initial, onSubmit }: Props) {
  const c = useThemeColors();
  const now = new Date();
  const [kind, setKind] = useState<UserEvent['kind']>(initial?.kind ?? 'birthday');
  const [title, setTitle] = useState(initial?.title ?? '');
  const [day, setDay] = useState(String(initial?.day ?? now.getDate()));
  const [month, setMonth] = useState(initial?.month ?? now.getMonth() + 1);
  const [year, setYear] = useState(initial?.year ? String(initial.year) : '');
  const [repeat, setRepeat] = useState<UserEvent['repeat']>(initial?.repeat ?? 'yearly');
  const [important, setImportant] = useState(initial?.important ?? true);
  const [note, setNote] = useState(initial?.note ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit() {
    const event: UserEvent = {
      id: initial?.id ?? randomUUID(),
      kind,
      title: title.trim(),
      month,
      day: toInt(day) ?? 0,
      year: toInt(year),
      repeat: kind === 'birthday' ? 'yearly' : repeat,
      important,
      note: note.trim() || null,
    };
    const problem = validateUserEvent(event, now.getFullYear());
    setError(problem);
    if (problem) return;
    setSaving(true);
    try {
      await onSubmit(event);
    } finally {
      setSaving(false);
    }
  }

  const input = [styles.input, { color: c.text }];
  const isBirthday = kind === 'birthday';

  return (
    <View style={styles.form}>
      {initial ? null : (
        <Segmented<UserEvent['kind']>
          options={[
            { value: 'birthday', label: 'Doğum günü' },
            { value: 'special', label: 'Özel gün' },
          ]}
          value={kind}
          onChange={setKind}
        />
      )}

      <Group>
        <Row last>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder={isBirthday ? 'İsim' : 'Başlık'}
            placeholderTextColor={c.faint}
            accessibilityLabel={isBirthday ? 'İsim' : 'Başlık'}
            style={input}
          />
        </Row>
      </Group>

      <SectionLabel>Tarih</SectionLabel>
      <Group>
        <Row>
          <Text style={[styles.rowLabel, { color: c.text }]}>Gün</Text>
          <TextInput
            value={day}
            onChangeText={setDay}
            keyboardType="number-pad"
            maxLength={2}
            accessibilityLabel="Gün"
            style={[input, styles.small]}
          />
        </Row>
        <Row last={!(isBirthday || repeat === 'once')}>
          <View style={styles.months}>
            {MONTH_NAMES.map((name, i) => {
              const active = month === i + 1;
              return (
                <Pressable
                  key={name}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={name}
                  onPress={() => setMonth(i + 1)}
                  style={[styles.monthChip, { backgroundColor: active ? c.text : c.chip }]}>
                  <Text style={[styles.monthText, { color: active ? c.background : c.text }]}>{name.slice(0, 3)}</Text>
                </Pressable>
              );
            })}
          </View>
        </Row>
        {isBirthday || repeat === 'once' ? (
          <Row last>
            <Text style={[styles.rowLabel, { color: c.text }]}>{isBirthday ? 'Doğum yılı (isteğe bağlı)' : 'Yıl'}</Text>
            <TextInput
              value={year}
              onChangeText={setYear}
              keyboardType="number-pad"
              maxLength={4}
              placeholder="—"
              placeholderTextColor={c.faint}
              accessibilityLabel="Yıl"
              style={[input, styles.small]}
            />
          </Row>
        ) : null}
      </Group>

      {isBirthday ? null : (
        <Segmented<UserEvent['repeat']>
          options={[
            { value: 'yearly', label: 'Her yıl' },
            { value: 'once', label: 'Bir kez' },
          ]}
          value={repeat}
          onChange={setRepeat}
        />
      )}

      <Group>
        <SwitchRow
          label="Önemli"
          hint="Önemli günler için bildirim gelir ve üstte görünür."
          value={important}
          onChange={setImportant}
          last
        />
      </Group>

      <SectionLabel>Not</SectionLabel>
      <Group>
        <Row last>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="İsteğe bağlı"
            placeholderTextColor={c.faint}
            multiline
            accessibilityLabel="Not"
            style={[input, styles.note]}
          />
        </Row>
      </Group>

      {error ? <Text style={[styles.error, { color: c.danger }]}>{error}</Text> : null}

      <Pressable
        accessibilityRole="button"
        disabled={saving}
        onPress={submit}
        style={[styles.save, { backgroundColor: c.text, opacity: saving ? 0.5 : 1 }]}>
        <Text style={[styles.saveText, { color: c.background }]}>Kaydet</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 12 },
  input: { flex: 1, fontSize: 16, paddingVertical: 4 },
  small: { flex: 0, minWidth: 64, textAlign: 'right' },
  rowLabel: { flex: 1, fontSize: 15.5 },
  months: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  monthChip: { width: '23%', alignItems: 'center', paddingVertical: 7, borderRadius: 8 },
  monthText: { fontSize: 13.5, fontWeight: '600' },
  note: { minHeight: 60, textAlignVertical: 'top' },
  error: { fontSize: 14, fontWeight: '600', marginHorizontal: 4 },
  save: { borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginTop: 4 },
  saveText: { fontSize: 16, fontWeight: '700' },
});
