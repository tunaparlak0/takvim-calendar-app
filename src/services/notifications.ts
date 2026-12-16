import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { PlannedNotification } from '@/domain/types';

export const IMPORTANT_CHANNEL_ID = 'important';

const isWeb = () => Platform.OS === 'web';

/** Shows notifications while the app is open and creates the Android channel. */
export async function configureNotifications(): Promise<void> {
  if (isWeb()) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(IMPORTANT_CHANNEL_ID, {
      name: 'Önemli etkinlikler',
      // Documented in the SDK 58 notifications API; the import plugin cannot follow its re-export.
      // eslint-disable-next-line import/namespace
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (isWeb()) return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/**
 * The value the notifications switch ends up with: turning it on asks for
 * permission and stays off when the system says no.
 */
export async function resolveNotificationsSwitch(
  wanted: boolean,
  requestPermission: () => Promise<boolean> = requestNotificationPermission,
): Promise<boolean> {
  return wanted ? requestPermission() : false;
}

/** Replaces every scheduled notification with the given plan. */
export async function applyNotificationPlan(plan: PlannedNotification[]): Promise<void> {
  if (isWeb()) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const n of plan) {
    await Notifications.scheduleNotificationAsync({
      identifier: n.id,
      content: { title: n.title, body: n.body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.date, channelId: IMPORTANT_CHANNEL_ID },
    });
  }
}

export async function showNow(n: PlannedNotification): Promise<void> {
  if (isWeb()) return;
  await Notifications.scheduleNotificationAsync({
    identifier: n.id,
    content: { title: n.title, body: n.body },
    trigger: null,
  });
}
