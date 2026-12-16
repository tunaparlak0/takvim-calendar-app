import * as Notifications from 'expo-notifications';
import { applyNotificationPlan, IMPORTANT_CHANNEL_ID, resolveNotificationsSwitch, showNow } from '../notifications';

jest.mock('expo-notifications', () => ({
  cancelAllScheduledNotificationsAsync: jest.fn(async () => {}),
  scheduleNotificationAsync: jest.fn(async () => 'id'),
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));

const mocked = Notifications as jest.Mocked<typeof Notifications>;

beforeEach(() => jest.clearAllMocks());

test('applyNotificationPlan cancels then schedules each item with a date trigger on the important channel', async () => {
  const date = new Date('2026-12-17T17:00:00.000Z');
  await applyNotificationPlan([
    { id: 'a', date, title: 'Yarın doğum günü', body: "Yarın Ayşe'nin doğum günü." },
    { id: 'b', date: new Date('2026-12-18T06:00:00.000Z'), title: 'Bugün doğum günü', body: 'x' },
  ]);

  expect(mocked.cancelAllScheduledNotificationsAsync).toHaveBeenCalledTimes(1);
  expect(mocked.scheduleNotificationAsync).toHaveBeenCalledTimes(2);
  expect(mocked.scheduleNotificationAsync).toHaveBeenNthCalledWith(1, {
    identifier: 'a',
    content: { title: 'Yarın doğum günü', body: "Yarın Ayşe'nin doğum günü." },
    trigger: { type: 'date', date, channelId: IMPORTANT_CHANNEL_ID },
  });
  const cancelOrder = mocked.cancelAllScheduledNotificationsAsync.mock.invocationCallOrder[0];
  const scheduleOrder = mocked.scheduleNotificationAsync.mock.invocationCallOrder[0];
  expect(cancelOrder).toBeLessThan(scheduleOrder);
});

describe('resolveNotificationsSwitch', () => {
  test('turning on asks for permission and stays off when it is denied', async () => {
    const denied = jest.fn(async () => false);
    await expect(resolveNotificationsSwitch(true, denied)).resolves.toBe(false);
    expect(denied).toHaveBeenCalledTimes(1);
  });

  test('turning on with permission granted', async () => {
    await expect(resolveNotificationsSwitch(true, async () => true)).resolves.toBe(true);
  });

  test('turning off never asks', async () => {
    const request = jest.fn(async () => true);
    await expect(resolveNotificationsSwitch(false, request)).resolves.toBe(false);
    expect(request).not.toHaveBeenCalled();
  });
});

test('showNow presents a notification at once', async () => {
  await showNow({ id: 'c', date: new Date(), title: 'Maç saati değişti', body: 'x' });
  expect(mocked.scheduleNotificationAsync).toHaveBeenCalledWith({
    identifier: 'c',
    content: { title: 'Maç saati değişti', body: 'x' },
    trigger: null,
  });
});
