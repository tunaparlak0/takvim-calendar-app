import { Platform, StyleSheet, Text } from 'react-native';
import { Group, SectionLabel, SwitchRow } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { requestNotificationPermission } from '@/services/notifications';
import { useAppData } from '@/state/AppDataProvider';
import { useThemeColors } from '@/theme/colors';

export default function NotificationSettings() {
  const c = useThemeColors();
  const { settings, updateSettings } = useAppData();
  const off = !settings.notificationsEnabled;

  async function setEnabled(enabled: boolean) {
    if (enabled) await requestNotificationPermission();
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
          label="Özel günler"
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
