const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1']);

/**
 * During development the Worker runs on the dev machine as `localhost`, which a phone
 * cannot reach. When the app was loaded from a dev server (`devHostUri`, e.g.
 * "192.168.1.104:8081"), point a loopback API address at that machine instead.
 */
export function resolveApiUrl(configured: string | undefined, devHostUri: string | undefined): string | undefined {
  if (!configured || !devHostUri) return configured;
  const url = new URL(configured);
  if (!LOOPBACK_HOSTS.has(url.hostname)) return configured;
  const devHost = devHostUri.split(':')[0];
  if (!devHost) return configured;
  url.hostname = devHost;
  return url.toString().replace(/\/$/, '');
}
