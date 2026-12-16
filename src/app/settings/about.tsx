import Constants from 'expo-constants';
import { openBrowserAsync } from 'expo-web-browser';
import { Pressable, StyleSheet, Text } from 'react-native';
import { Group, Row, SectionLabel } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { useThemeColors } from '@/theme/colors';

const SOURCES = [
  { label: 'Maç verileri', name: 'ESPN', url: 'https://www.espn.com/soccer/' },
  { label: 'Tatil verileri', name: 'Nager.Date', url: 'https://date.nager.at' },
];

export default function About() {
  const c = useThemeColors();
  return (
    <Screen title="Hakkında">
      <Text style={[styles.title, { color: c.text }]}>Takvim</Text>
      <Text style={[styles.body, { color: c.muted }]}>
        Doğum günleri, özel günler, bayramlar ve takımının maçları tek bir yerde.
      </Text>

      <SectionLabel>Veri kaynakları</SectionLabel>
      <Group>
        {SOURCES.map((s, i) => (
          <Pressable key={s.name} accessibilityRole="link" onPress={() => openBrowserAsync(s.url)}>
            <Row last={i === SOURCES.length - 1}>
              <Text style={[styles.label, { color: c.text }]}>{s.label}</Text>
              <Text style={[styles.link, { color: c.muted }]}>{s.name} ›</Text>
            </Row>
          </Pressable>
        ))}
      </Group>
      <Text style={[styles.note, { color: c.faint }]}>
        Bu veriler kaynaklarına aittir. Maç saatleri değişebilir; uygulama düzenli olarak günceller.
      </Text>

      <Text style={[styles.version, { color: c.faint }]}>Sürüm {Constants.expoConfig?.version ?? '—'}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800' },
  body: { fontSize: 15, lineHeight: 21 },
  label: { flex: 1, fontSize: 15.5, fontWeight: '600' },
  link: { fontSize: 14 },
  note: { fontSize: 12.5, marginHorizontal: 6 },
  version: { fontSize: 12.5, textAlign: 'center', marginTop: 12 },
});
