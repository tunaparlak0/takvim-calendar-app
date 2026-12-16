import { createSyncQueue } from '../syncQueue';

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((r) => (resolve = r));
  return { promise, resolve };
}

test('runs once when idle', async () => {
  const run = jest.fn(async () => {});
  const queue = createSyncQueue(run);
  await queue.request();
  expect(run).toHaveBeenCalledTimes(1);
  expect(queue.isRunning()).toBe(false);
});

test('requests made during a run cause exactly one more run afterwards', async () => {
  const first = deferred();
  let calls = 0;
  const run = jest.fn(async () => {
    calls += 1;
    if (calls === 1) await first.promise;
  });
  const queue = createSyncQueue(run);

  const a = queue.request();
  const b = queue.request(); // e.g. the user picked another team mid-sync
  const c = queue.request();
  expect(queue.isRunning()).toBe(true);
  first.resolve();
  await Promise.all([a, b, c]);

  expect(run).toHaveBeenCalledTimes(2);
});

test('reports when it starts and stops running', async () => {
  const states: boolean[] = [];
  const queue = createSyncQueue(async () => {}, (running) => states.push(running));
  await queue.request();
  expect(states).toEqual([true, false]);
});

test('a failed run does not block later runs', async () => {
  const run = jest.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
  const queue = createSyncQueue(run);
  await expect(queue.request()).resolves.toBeUndefined();
  await queue.request();
  expect(run).toHaveBeenCalledTimes(2);
});
