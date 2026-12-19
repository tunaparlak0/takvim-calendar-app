import { randomUUID } from 'expo-crypto';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MONTH_NAMES, parseLocalDate, type LocalDate } from '@/domain/dates';
import {
  availableReminders,
  defaultReminders,
  defaultRepeat,
  EVENT_KINDS,
  parseTimeInput,
  REMINDER_LABELS,
} from '@/domain/eventKinds';
import { validateUserEvent } from '@/domain/eventValidation';
import type { ReminderOffset, UserEvent, UserEventKind } from '@/domain/types';
import { useThemeColors } from '@/theme/colors';
import { Group, Row, Segmented, SectionLabel, SwitchRow } from './Field';

interface Props {
  initial: UserEvent | null;
  /** Prefills the date of a new event, e.g. the day picked in the calendar. */
  initialDate?: LocalDate | null;
  onSubmit(e: UserEvent): Promise<void>;
}

const toInt = (text: string): number | null => (/^\d+$/.test(text.trim()) ? Number(text.trim()) : null);

export function EventForm({ initial, initialDate = null, onSubmit }: Props) {
  const c = useThemeColors();
  const now = new Date();
  const start = initialDate
    ? parseLocalDate(initialDate)
    : { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };

  // A new event starts with the type question; editing goes straight to the form.
  const [kind, setKind] = useState<UserEventKind | null>(initial?.kind ?? null);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [day, setDay] = useState(String(initial?.day ?? start.day));
  const [month, setMonth] = useState(initial?.month ?? start.month);
  const [year, setYear] = useState(initial?.year ? String(initial.year) : '');
  const [timeText, setTimeText] = useState(initial?.time ?? '');
  const [repeat, setRepeat] = useState<UserEvent['repeat']>(initial?.repeat ?? 'yearly');
  const [important, setImportant] = useState(initial?.important ?? true);
  // null until the user touches the reminders: until then they follow the type's defaults.
  const [pickedReminders, setPickedReminders] = useState<ReminderOffset[] | null>(initial?.reminders ?? null);
  const [note, setNote] = useState(initial?.note ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function chooseKind(next: UserEventKind) {
    setKind(next);
    setRepeat(defaultRepeat(next));
    if (next === 'birthday') {
      // The year of a birthday is the birth year, never the calendar year.
      if (!initial) setYear('');
    } else if (!year) {
      setYear(String(start.year));
    }
  }

  if (kind === null) {
    return (
      <View style={styles.form}>
        <Text style={[styles.question, { color: c.text }]}>Ne ekliyorsun?</Text>
        <View style={styles.kindGrid}>
          {EVENT_KINDS.map((k) => (
            <Pressable
              key={k.kind}
              accessibilityRole="button"
              accessibilityLabel={k.label}
              onPress={() => chooseKind(k.kind)}
              style={({ pressed }) => [styles.kindTile, { backgroundColor: c.card, opacity: pressed ? 0.7 : 1 }]}>
              <Text style={styles.kindIcon}>{k.icon}</Text>
              <Text style={[styles.kindLabel, { color: c.text }]}>{k.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    );
  }

  const isBirthday = kind === 'birthday';
  const parsedTime = parseTimeInput(timeText);
  const time = typeof parsedTime === 'string' ? parsedTime : null;
  const offered = availableReminders(time);
  const reminders = (pickedReminders ?? defaultReminders(kind, time !== null)).filter((r) => offered.includes(r));
  const showYear = isBirthday || repeat === 'once';

  function toggleReminder(r: ReminderOffset) {
    const next = reminders.includes(r) ? reminders.filter((x) => x !== r) : [...reminders, r];
    setPickedReminders(offered.filter((x) => next.includes(x)));
  }

  async function submit() {
    if (kind === null) return;
    if (parsedTime === undefined) {
      setError('Saat geçerli değil. Örnek: 14:30');
      return;
    }
    const event: UserEvent = {
      id: initial?.id ?? randomUUID(),
      kind,
      title: title.trim(),
      month,
      day: toInt(day) ?? 0,
      year: showYear ? toInt(year) : null,
      time,
      repeat: isBirthday ? 'yearly' : repeat,
      important,
      reminders,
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

  return (
    <View style={styles.form}>
      <View style={styles.chips}>
        {EVENT_KINDS.map((k) => {
          const active = k.kind === kind;
          return (
            <Pressable
              key={k.kind}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={k.label}
              onPress={() => chooseKind(k.kind)}
              style={[styles.chip, { backgroundColor: active ? c.text : c.chip }]}>
              <Text style={[styles.chipText, { color: active ? c.background : c.text }]}>
                {k.icon} {k.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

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
        <Row>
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
        {showYear ? (
          <Row>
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
        <Row last>
          <Text style={[styles.rowLabel, { color: c.text }]}>Saat (isteğe bağlı)</Text>
          <TextInput
            value={timeText}
            onChangeText={setTimeText}
            onBlur={() => {
              if (typeof parsedTime === 'string') setTimeText(parsedTime);
            }}
            keyboardType="numbers-and-punctuation"
            maxLength={5}
            placeholder="Tüm gün"
            placeholderTextColor={c.faint}
            accessibilityLabel="Saat"
            style={[input, styles.small]}
          />
        </Row>
      </Group>

      {isBirthday ? null : (
        <Segmented<UserEvent['repeat']>
          options={[
            { value: 'once', label: 'Bir kez' },
            { value: 'yearly', label: 'Her yıl' },
          ]}
          value={repeat}
          onChange={setRepeat}
        />
      )}

      <SectionLabel>Hatırlatma</SectionLabel>
      <View style={styles.chips}>
        {offered.map((r) => {
          const active = reminders.includes(r);
          return (
            <Pressable
              key={r}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: active }}
              accessibilityLabel={REMINDER_LABELS[r]}
              onPress={() => toggleReminder(r)}
              style={[styles.chip, { backgroundColor: active ? c.text : c.chip }]}>
              <Text style={[styles.chipText, { color: active ? c.background : c.text }]}>
                {active ? '✓ ' : ''}
                {REMINDER_LABELS[r]}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={[styles.hint, { color: c.muted }]}>
        {reminders.length === 0
          ? 'Bu etkinlik için bildirim gelmez.'
          : time === null
            ? 'Saat girilmediği için hatırlatmalar 09:00’da gelir. Saat girersen 15 dk ve 1 saat önce de seçilebilir.'
            : 'Seçtiğin her hatırlatma için ayrı bildirim gelir.'}
      </Text>

      <Group>
        <SwitchRow
          label="Önemli"
          hint="Ana ekranda “Yaklaşan önemli” bölümünde görünür."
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
  question: { fontSize: 20, fontWeight: '700', marginHorizontal: 4 },
  kindGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kindTile: { width: '48%', flexGrow: 1, borderRadius: 14, paddingVertical: 16, paddingHorizontal: 14, gap: 6 },
  kindIcon: { fontSize: 24 },
  kindLabel: { fontSize: 15.5, fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 99 },
  chipText: { fontSize: 14, fontWeight: '600' },
  hint: { fontSize: 13, lineHeight: 18, marginHorizontal: 4, marginTop: -4 },
  input: { flex: 1, fontSize: 16, paddingVertical: 4 },
  small: { flex: 0, minWidth: 72, textAlign: 'right' },
  rowLabel: { flex: 1, fontSize: 15.5 },
  months: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  monthChip: { width: '23%', alignItems: 'center', paddingVertical: 7, borderRadius: 8 },
  monthText: { fontSize: 13.5, fontWeight: '600' },
  note: { minHeight: 60, textAlignVertical: 'top' },
  error: { fontSize: 14, fontWeight: '600', marginHorizontal: 4 },
  save: { borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginTop: 4 },
  saveText: { fontSize: 16, fontWeight: '700' },
});
