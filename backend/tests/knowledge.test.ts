import { createHash } from 'node:crypto';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { buildApp } from '../src/app.ts';
import { readRelease, releasePath } from '../src/repositories/release.repository.ts';

const release = { version: 3, publishedAt: '2027-01-05', sources: [], playbooks: [], resources: [] };
// Spacing and accents must reach the phone unchanged, or the checksum would not match.
const text = `${JSON.stringify({ ...release, publishedAt: '2027-01-05 é' }, null, 2)}\n`;
let app: Awaited<ReturnType<typeof buildApp>>;

function save(content: string) {
  const path = join(mkdtempSync(join(tmpdir(), 'release-')), 'release.json');
  writeFileSync(path, content);
  return path;
}

beforeEach(async () => {
  app = await buildApp({
    interpret: vi.fn(),
    release: readRelease(save(text)),
    getAlerts: vi.fn(),
  });
});
afterEach(() => app.close());

it('describes the current release', async () => {
  const response = await app.inject('/api/v1/knowledge/manifest');
  expect(response.json()).toEqual({
    version: 3,
    publishedAt: '2027-01-05 é',
    checksum: createHash('sha256').update(text).digest('hex'),
  });
});

it.each([0, 2])('sends the exact release to a phone with version %i', async (since) => {
  const response = await app.inject(`/api/v1/knowledge/updates?since=${since}`);
  expect(response.statusCode).toBe(200);
  expect(response.headers['content-type']).toMatch(/application\/json/);
  expect(response.body).toBe(text);
});

it.each([3, 4])('sends nothing to a phone with version %i', async (since) => {
  const response = await app.inject(`/api/v1/knowledge/updates?since=${since}`);
  expect(response.statusCode).toBe(204);
  expect(response.body).toBe('');
});

it.each(['', '?since=', '?since=x', '?since=-1', '?since=1.5', '?since=1&since=2'])(
  'refuses "%s"',
  async (query) => {
    const response = await app.inject(`/api/v1/knowledge/updates${query}`);
    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ error: 'invalid_request' });
  },
);

it('limits requests', async () => {
  const codes = [];
  for (let i = 0; i < 31; i++) {
    codes.push((await app.inject('/api/v1/knowledge/manifest')).statusCode);
  }
  expect(codes.at(29)).toBe(200);
  expect(codes.at(30)).toBe(429);
});

it('reads the release that ships with the app, and refuses a broken one', () => {
  expect(readRelease(releasePath).release.version).toBeGreaterThanOrEqual(1);
  expect(() => readRelease(save('{"version": 0}'))).toThrow();
});
