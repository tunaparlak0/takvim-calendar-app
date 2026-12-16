import * as BackgroundTask from 'expo-background-task';
import * as SQLite from 'expo-sqlite';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { DB_NAME, migrateDb } from '@/data/db';
import { runSync } from './syncRunner';

export const BACKGROUND_SYNC_TASK = 'takvim-background-sync';
/** Minutes; the OS treats this as a minimum and picks the real time itself. */
const MINIMUM_INTERVAL = 120;

// Defined at module scope so the OS can run it while the app is closed.
if (Platform.OS !== 'web') {
  TaskManager.defineTask(BACKGROUND_SYNC_TASK, async () => {
    try {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await migrateDb(db);
      await runSync(db, new Date());
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch (error) {
      console.error('Background sync failed:', error);
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}

export async function registerBackgroundSync(): Promise<void> {
  if (Platform.OS === 'web') return;
  const status = await BackgroundTask.getStatusAsync();
  if (status !== BackgroundTask.BackgroundTaskStatus.Available) return;
  if (await TaskManager.isTaskRegisteredAsync(BACKGROUND_SYNC_TASK)) return;
  await BackgroundTask.registerTaskAsync(BACKGROUND_SYNC_TASK, { minimumInterval: MINIMUM_INTERVAL });
}
