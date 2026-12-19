import { useState } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import { Group, SectionLabel, SwitchRow } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { resolveNotificationsSwitch } from '@/services/notifications';
import { useAppData } from '@/state/AppDataProvider';
import { useThemeColors } from '@/theme/colors';

export default function NotificationSettings() {
  const c = useThemeColors();
  const { settings, updateSettings } = useAppData();
  const [denied, setDenied] = useState(false);
  const off = !settings.notificationsEnabled;

  async function setEnabled(wanted: boolean) {
    const enabled = await resolveNotificationsSwitch(wanted);
    setDenied(wanted && !enabled);
    await updateSettings({ notificationsEnabled: enabled });
  }

  return (
    <Screen title="Bildirimler">
      <Group>
        <SwitchRow
          label="Bildirimler"
          hint="Sadece önemli etkinlikler için."
          value={settings.notificationsEnabled}
          onChange={setEnabled}
          last
        />
      </Group>
      {denied && Platform.OS !== 'web' ? (
        <Text style={[styles.note, { color: c.danger }]}>
          Bildirim izni verilmedi. Açmak için telefonun Ayarlar uygulamasında Takvim için bildirimlere izin ver.
        </Text>
      ) : null}

      <SectionLabel>Hangi etkinlikler</SectionLabel>
      <Group>
        <SwitchRow
          label="Doğum günleri"
          hint="Bir gün önce 20:00'de ve o gün 09:00'da"
          value={settings.notifyBirthdays}
          onChange={(notifyBirthdays) => updateSettings({ notifyBirthdays })}
          disabled={off}
        />
        <SwitchRow
          label="Kendi etkinliklerin"
          hint="O gün 09:00'da"
          value={settings.notifySpecialDays}
          onChange={(notifySpecialDays) => updateSettings({ notifySpecialDays })}
          disabled={off}
        />
        <SwitchRow
          label="Tatiller ve bayramlar"
          hint="O gün 09:00'da"
          value={settings.notifyHolidays}
          onChange={(notifyHolidays) => updateSettings({ notifyHolidays })}
          disabled={off}
        />
        <SwitchRow
          label="Maçlar"
          hint="Derbiler, Avrupa ve milli maçlar: başlamadan 1 saat önce"
          value={settings.notifyMatches}
          onChange={(notifyMatches) => updateSettings({ notifyMatches })}
          disabled={off}
          last
        />
      </Group>

      {Platform.OS === 'web' ? (
        <Text style={[styles.note, { color: c.faint }]}>Bildirimler telefonda çalışır, web önizlemesinde gönderilmez.</Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: { fontSize: 12.5, marginHorizontal: 6 },
});
