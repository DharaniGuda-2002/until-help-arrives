import { createHash } from 'node:crypto';

type Handler = (path: string) => Promise<Response>;

const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');

/** Serves a release the way the backend does. `manifest` replaces parts of the manifest. */
export function releaseServer(release: { version: number }, manifest: object = {}): Handler {
  const text = JSON.stringify(release);
  return async (path) =>
    path === '/api/v1/knowledge/manifest'
      ? Response.json({
          version: release.version,
          publishedAt: '2027-01-01',
          checksum: sha256(text),
          ...manifest,
        })
      : new Response(text);
}

export function useServer(handler: Handler) {
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.test';
  return jest
    .spyOn(globalThis, 'fetch')
    .mockImplementation((url) => handler(String(url).replace('https://api.example.test', '')));
}
