import { type Href, router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';
import { Group, Row } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { CLUBS } from '@/domain/teams';
import { useAppData } from '@/state/AppDataProvider';
import { useThemeColors } from '@/theme/colors';

export default function Settings() {
  const c = useThemeColors();
  const { settings } = useAppData();

  const matchSummary = !settings.matchesEnabled
    ? 'Kapalı'
    : [settings.team ? CLUBS[settings.team].name : null, settings.nationalTeam ? 'Milli takım' : null]
        .filter(Boolean)
        .join(' · ') || 'Takım seçilmedi';

  const items: { label: string; value: string; href: Href }[] = [
    { label: 'Maçlar', value: matchSummary, href: '/settings/matches' },
    { label: 'Bildirimler', value: settings.notificationsEnabled ? 'Açık' : 'Kapalı', href: '/settings/notifications' },
    { label: 'Hakkında', value: '', href: '/settings/about' },
  ];

  return (
    <Screen title="Ayarlar">
      <Group>
        {items.map((item, i) => (
          <Pressable key={item.label} accessibilityRole="button" onPress={() => router.push(item.href)}>
            <Row last={i === items.length - 1}>
              <Text style={[styles.label, { color: c.text }]}>{item.label}</Text>
              <Text style={[styles.value, { color: c.muted }]}>{item.value}</Text>
              <Text style={[styles.chevron, { color: c.faint }]}>›</Text>
            </Row>
          </Pressable>
        ))}
      </Group>
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { flex: 1, fontSize: 15.5, fontWeight: '600' },
  value: { fontSize: 14 },
  chevron: { fontSize: 22, marginLeft: 4 },
});
