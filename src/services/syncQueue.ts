export interface SyncQueue {
  /** Runs now, or once more after the run in progress; resolves when that run is done. */
  request(): Promise<void>;
  isRunning(): boolean;
}

/**
 * Serialises syncs. A request made while a sync runs is not dropped: one more
 * sync follows, so it sees the latest settings (e.g. a team picked mid-sync).
 */
export function createSyncQueue(
  run: () => Promise<void>,
  onRunningChange: (running: boolean) => void = () => {},
): SyncQueue {
  let current: Promise<void> | null = null;
  let pending: Promise<void> | null = null;

  const runSafely = async () => {
    try {
      await run();
    } catch (error) {
      console.warn('Sync failed:', error);
    }
  };

  const start = (): Promise<void> => {
    onRunningChange(true);
    current = runSafely().finally(() => {
      current = null;
      if (!pending) onRunningChange(false);
    });
    return current;
  };

  return {
    request() {
      if (!current) return start();
      pending ??= current.then(() => {
        pending = null;
        return start();
      });
      return pending;
    },
    isRunning: () => current !== null,
  };
}
