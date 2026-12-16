import { StyleSheet, Text } from 'react-native';
import { Group, SectionLabel, SwitchRow } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { TeamPicker } from '@/components/TeamPicker';
import { useAppData } from '@/state/AppDataProvider';
import { useThemeColors } from '@/theme/colors';

/** Matches are optional across the whole app (spec 3.5). */
export default function MatchSettings() {
  const c = useThemeColors();
  const { settings, updateSettings, syncing } = useAppData();
  const off = !settings.matchesEnabled;

  return (
    <Screen title="Maçlar">
      <Group>
        <SwitchRow
          label="Maçları takvimde göster"
          hint="Kapalıyken hiçbir yerde maç görünmez ve bildirim gelmez."
          value={settings.matchesEnabled}
          onChange={(matchesEnabled) => updateSettings({ matchesEnabled })}
          last
        />
      </Group>

      <SectionLabel>Takımın</SectionLabel>
      <TeamPicker value={settings.team} onChange={(team) => updateSettings({ team })} allowNone disabled={off} />
      <Text style={[styles.note, { color: c.faint }]}>Süper Lig ve Avrupa kupası maçları gösterilir.</Text>

      <Group>
        <SwitchRow
          label="Türkiye milli takımı"
          hint="Elemeler, Uluslar Ligi, turnuvalar"
          value={settings.nationalTeam}
          onChange={(nationalTeam) => updateSettings({ nationalTeam })}
          disabled={off}
          last
        />
      </Group>

      {syncing ? <Text style={[styles.note, { color: c.faint }]}>Maçlar güncelleniyor…</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: { fontSize: 12.5, marginHorizontal: 6 },
});
