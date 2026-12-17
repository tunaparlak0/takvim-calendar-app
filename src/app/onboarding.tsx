import type { ClubKey } from '@shared/contract';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TeamPicker } from '@/components/TeamPicker';
import { onboardingResult } from '@/domain/onboarding';
import { registerBackgroundSync } from '@/services/backgroundSync';
import { requestNotificationPermission } from '@/services/notifications';
import { useAppData } from '@/state/AppDataProvider';
import { type ThemeColors, useThemeColors } from '@/theme/colors';

type Step = 'welcome' | 'team' | 'national' | 'notifications';

export default function Onboarding() {
  const c = useThemeColors();
  const { updateSettings } = useAppData();
  const [step, setStep] = useState<Step>('welcome');
  const [team, setTeam] = useState<ClubKey | null | undefined>(undefined);
  const [nationalTeam, setNationalTeam] = useState(false);
  const [saving, setSaving] = useState(false);

  async function finish(askPermission: boolean) {
    setSaving(true);
    const notificationsGranted = askPermission ? await requestNotificationPermission() : false;
    await updateSettings(onboardingResult({ team: team ?? null, nationalTeam, notificationsGranted }));
    await registerBackgroundSync().catch(() => {});
    // The root layout's guard moves to the home screen once onboardingDone is saved.
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: c.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        {step === 'welcome' && (
          <>
            <Text style={[styles.title, { color: c.text }]}>Takvim</Text>
            <Text style={[styles.body, { color: c.muted }]}>
              Doğum günleri, özel günler, bayramlar ve takımının maçları tek bir yerde.
            </Text>
            <PrimaryButton c={c} label="Başla" onPress={() => setStep('team')} />
          </>
        )}

        {step === 'team' && (
          <>
            <Text style={[styles.title, { color: c.text }]}>Hangi takımı tutuyorsun?</Text>
            <Text style={[styles.body, { color: c.muted }]}>
              Seçtiğin takımın Süper Lig ve Avrupa kupası maçları takvimde görünür. Sonra ayarlardan değiştirebilirsin.
            </Text>
            <TeamPicker value={team} onChange={setTeam} allowNone noneLabel="Kulüp maçı istemiyorum" />
            <PrimaryButton c={c} label="Devam" disabled={team === undefined} onPress={() => setStep('national')} />
          </>
        )}

        {step === 'national' && (
          <>
            <Text style={[styles.title, { color: c.text }]}>Türkiye milli takımının maçları da görünsün mü?</Text>
            <Text style={[styles.body, { color: c.muted }]}>Elemeler, Uluslar Ligi, hazırlık maçları ve turnuvalar.</Text>
            <View style={styles.row}>
              <SecondaryButton
                c={c}
                label="Hayır"
                flex
                onPress={() => {
                  setNationalTeam(false);
                  setStep('notifications');
                }}
              />
              <PrimaryButton
                c={c}
                label="Evet"
                flex
                onPress={() => {
                  setNationalTeam(true);
                  setStep('notifications');
                }}
              />
            </View>
          </>
        )}

        {step === 'notifications' && (
          <>
            <Text style={[styles.title, { color: c.text }]}>Bildirimler</Text>
            <Text style={[styles.body, { color: c.muted }]}>
              Sadece önemli etkinlikler için bildirim gönderiyoruz: doğum günleri, bayramlar, derbiler ve Avrupa maçları
              gibi. Her şey için değil.
            </Text>
            <PrimaryButton c={c} label="Bildirimlere izin ver" disabled={saving} onPress={() => finish(true)} />
            <SecondaryButton c={c} label="Şimdi değil" disabled={saving} onPress={() => finish(false)} />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

interface ButtonProps {
  c: ThemeColors;
  label: string;
  onPress(): void;
  disabled?: boolean;
  flex?: boolean;
}

function PrimaryButton({ c, label, onPress, disabled, flex }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, { backgroundColor: c.text, opacity: disabled ? 0.4 : 1 }, flex && styles.flex]}>
      <Text style={[styles.buttonText, { color: c.background }]}>{label}</Text>
    </Pressable>
  );
}

function SecondaryButton({ c, label, onPress, disabled, flex }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, { backgroundColor: c.chip, opacity: disabled ? 0.4 : 1 }, flex && styles.flex]}>
      <Text style={[styles.buttonText, { color: c.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 24, gap: 18, flexGrow: 1, justifyContent: 'center', maxWidth: 560, width: '100%', alignSelf: 'center' },
  title: { fontSize: 28, fontWeight: '700' },
  body: { fontSize: 16, lineHeight: 22 },
  row: { flexDirection: 'row', gap: 12 },
  button: { borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  buttonText: { fontSize: 16, fontWeight: '700' },
  flex: { flex: 1 },
});
