import * as database from '@/database/database';
import { migrate } from '@/database/migrations';
import { releaseServer, useServer } from '@/test/fake-server';
import { NodeDatabase } from '@/test/node-sqlite';
import { testRelease } from '@/test/release-fixture';

import { onSync, syncGuides } from '../knowledge.sync';
import { getPlaybook, getSyncState, installRelease } from '../playbook.repository';

const start = new Date('2027-01-05T10:00:00Z');
let db: NodeDatabase;

beforeEach(async () => {
  jest.useFakeTimers({ now: start });
  db = new NodeDatabase();
  await migrate(db);
  await installRelease(db, testRelease(2));
  jest.spyOn(database, 'getDatabase').mockResolvedValue(db);
});

afterEach(() => {
  delete process.env.EXPO_PUBLIC_API_URL;
  jest.restoreAllMocks();
  jest.useRealTimers();
});

const title = async () => (await getPlaybook(db, 'kitchen_fire'))?.playbook.title;
const checkedAt = async () => (await getSyncState(db)).lastSuccessAt;

it('installs a newer release and records the check', async () => {
  const fetch = useServer(releaseServer(testRelease(3)));
  await syncGuides();
  expect(await title()).toBe('Test guide v3');
  expect(await getSyncState(db)).toEqual({
    activeVersion: 3,
    lastAttemptAt: start.toISOString(),
    lastSuccessAt: start.toISOString(),
  });
  expect(fetch.mock.calls.map(([url]) => url)).toEqual([
    'https://api.example.test/api/v1/knowledge/manifest',
    'https://api.example.test/api/v1/knowledge/updates?since=2',
  ]);
});

it.each([1, 2])('downloads nothing when the server has version %i', async (version) => {
  const fetch = useServer(releaseServer(testRelease(version)));
  await syncGuides();
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(await title()).toBe('Test guide v2');
  expect(await checkedAt()).toBe(start.toISOString());
});

const untrusted = testRelease(3);
untrusted.sources[0].url = 'https://example.com/';
const unsourced = testRelease(3);
unsourced.playbooks[0].steps[0].sourceIds = [];

it.each([
  ['no internet', () => Promise.reject(new TypeError('Network request failed'))],
  ['a server error', async () => new Response('{}', { status: 500 })],
  ['a reply that is not JSON', async () => new Response('<html>')],
  ['a manifest without a version', async () => Response.json({ checksum: 'x' })],
  ['a wrong checksum', releaseServer(testRelease(3), { checksum: 'a'.repeat(64) })],
  ['a different version than announced', releaseServer(testRelease(3), { version: 4 })],
  ['an untrusted source', releaseServer(untrusted)],
  ['a step without a source', releaseServer(unsourced)],
])('keeps the saved guides after %s', async (_name, handler) => {
  useServer(handler);
  await expect(syncGuides()).resolves.toBeUndefined();
  expect(await title()).toBe('Test guide v2');
  expect(await getSyncState(db)).toEqual({
    activeVersion: 2,
    lastAttemptAt: start.toISOString(),
    lastSuccessAt: null,
  });
});

it('keeps the saved guides when installing is interrupted', async () => {
  await db.execAsync(
    `CREATE TRIGGER stop BEFORE INSERT ON local_playbooks BEGIN SELECT RAISE(ABORT, 'disk'); END;`,
  );
  useServer(releaseServer(testRelease(3)));
  await syncGuides();
  expect(await title()).toBe('Test guide v2');
  expect(await checkedAt()).toBeNull();
});

it('gives up on a server that never answers', async () => {
  useServer(() => new Promise(() => {}));
  jest.mocked(globalThis.fetch).mockImplementation(
    (_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      }),
  );
  const sync = syncGuides();
  await jest.advanceTimersByTimeAsync(30_000);
  await sync;
  expect(await title()).toBe('Test guide v2');
});

it('does nothing without a server address', async () => {
  const fetch = jest.spyOn(globalThis, 'fetch');
  await syncGuides();
  expect(fetch).not.toHaveBeenCalled();
  expect((await getSyncState(db)).lastAttemptAt).toBeNull();
});

it('does not fail when the database cannot be opened', async () => {
  const fetch = useServer(releaseServer(testRelease(3)));
  jest.mocked(database.getDatabase).mockRejectedValue(new Error('disk full'));
  await expect(syncGuides()).resolves.toBeUndefined();
  expect(fetch).not.toHaveBeenCalled();
});

it('tells listeners when a check has ended', async () => {
  const listener = jest.fn();
  const stop = onSync(listener);
  useServer(releaseServer(testRelease(3)));
  await syncGuides();
  expect(listener).toHaveBeenCalledTimes(1);
  stop();
  await syncGuides();
  expect(listener).toHaveBeenCalledTimes(1);
});
