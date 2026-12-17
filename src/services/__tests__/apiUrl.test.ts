import { resolveApiUrl } from '../apiUrl';

describe('resolveApiUrl', () => {
  it('points a localhost Worker at the dev machine a phone loaded the app from', () => {
    expect(resolveApiUrl('http://localhost:8787', '192.168.1.104:8081')).toBe('http://192.168.1.104:8787');
  });

  it('treats 127.0.0.1 like localhost', () => {
    expect(resolveApiUrl('http://127.0.0.1:8787', '192.168.1.104:8081')).toBe('http://192.168.1.104:8787');
  });

  it('keeps a deployed Worker address as it is', () => {
    expect(resolveApiUrl('https://takvim-api.example.workers.dev', '192.168.1.104:8081')).toBe(
      'https://takvim-api.example.workers.dev',
    );
  });

  it('keeps the address when there is no dev host (a release build)', () => {
    expect(resolveApiUrl('http://localhost:8787', undefined)).toBe('http://localhost:8787');
  });

  it('returns undefined when no address is configured', () => {
    expect(resolveApiUrl(undefined, '192.168.1.104:8081')).toBeUndefined();
  });
});
