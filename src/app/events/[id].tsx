import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { confirm } from '@/components/confirm';
import { EventForm } from '@/components/EventForm';
import { Group, Row } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { addDays, daysBetween, formatShortDate, MONTH_NAMES, toLocalDate } from '@/domain/dates';
import { eventKindInfo, REMINDER_LABELS } from '@/domain/eventKinds';
import { countdownLabel } from '@/domain/text';
import { useAppData } from '@/state/AppDataProvider';
import { goBack } from '@/state/navigation';
import { useThemeColors } from '@/theme/colors';

export default function EventDetail() {
  const c = useThemeColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userEvents, occurrencesBetween, saveEvent, removeEvent } = useAppData();
  const [editing, setEditing] = useState(false);
  const event = userEvents.find((e) => e.id === id);

  if (!event) {
    return (
      <Screen title="Etkinlik">
        <Text style={{ color: c.muted }}>Etkinlik bulunamadı.</Text>
      </Screen>
    );
  }

  if (editing) {
    return (
      <Screen title="Düzenle">
        <EventForm
          initial={event}
          onSubmit={async (e) => {
            await saveEvent(e);
            setEditing(false);
          }}
        />
      </Screen>
    );
  }

  const today = toLocalDate(new Date());
  const next = occurrencesBetween(today, addDays(today, 366)).find((o) => o.sourceId === event.id);
  const dateText = `${event.day} ${MONTH_NAMES[event.month - 1]}${event.year ? ` ${event.year}` : ''}`;
  const kindInfo = eventKindInfo(event.kind);
  const kindText = `${kindInfo.icon} ${kindInfo.label} · ${event.repeat === 'yearly' ? 'her yıl' : 'bir kez'}`;
  const reminderText =
    event.reminders.length === 0 ? 'Yok' : event.reminders.map((r) => REMINDER_LABELS[r]).join(', ');

  async function remove() {
    if (!event) return;
    if (await confirm('Silinsin mi?', `${event.title} takvimden kaldırılacak.`, 'Sil')) {
      await removeEvent(event.id);
      goBack();
    }
  }

  return (
    <Screen title={kindInfo.label}>
      <Text style={[styles.title, { color: c.text }]}>{event.title}</Text>
      <Text style={[styles.kind, { color: c.muted }]}>{kindText}</Text>

      <Group>
        <Row>
          <Text style={[styles.label, { color: c.muted }]}>Tarih</Text>
          <Text style={[styles.value, { color: c.text }]}>{dateText}</Text>
        </Row>
        <Row>
          <Text style={[styles.label, { color: c.muted }]}>Saat</Text>
          <Text style={[styles.value, { color: c.text }]}>{event.time ?? 'Tüm gün'}</Text>
        </Row>
        {next ? (
          <Row>
            <Text style={[styles.label, { color: c.muted }]}>Sıradaki</Text>
            <Text style={[styles.value, { color: c.text }]}>
              {formatShortDate(next.date)} · {countdownLabel(daysBetween(today, next.date))}
              {next.age !== null ? ` · ${next.age} yaşına giriyor` : ''}
            </Text>
          </Row>
        ) : null}
        <Row>
          <Text style={[styles.label, { color: c.muted }]}>Hatırlatma</Text>
          <Text style={[styles.value, { color: c.text }]}>{reminderText}</Text>
        </Row>
        <Row last={!event.note}>
          <Text style={[styles.label, { color: c.muted }]}>Önemli</Text>
          <Text style={[styles.value, { color: c.text }]}>{event.important ? 'Evet' : 'Hayır'}</Text>
        </Row>
        {event.note ? (
          <Row last>
            <Text style={[styles.note, { color: c.text }]}>{event.note}</Text>
          </Row>
        ) : null}
      </Group>

      <View style={styles.actions}>
        <Pressable accessibilityRole="button" onPress={() => setEditing(true)} style={[styles.button, { backgroundColor: c.text }]}>
          <Text style={[styles.buttonText, { color: c.background }]}>Düzenle</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={remove} style={[styles.button, { backgroundColor: c.chip }]}>
          <Text style={[styles.buttonText, { color: c.danger }]}>Sil</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800' },
  kind: { fontSize: 14, marginTop: -6 },
  label: { width: 80, fontSize: 14 },
  value: { flex: 1, fontSize: 15, fontWeight: '600', textAlign: 'right' },
  note: { flex: 1, fontSize: 15 },
  actions: { flexDirection: 'row', gap: 12, marginTop: 4 },
  button: { flex: 1, borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  buttonText: { fontSize: 16, fontWeight: '700' },
});
