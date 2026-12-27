import { act, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import * as database from '@/database/database';
import { migrate } from '@/database/migrations';
import { installRelease } from '@/modules/knowledge/playbook.repository';
import { releaseServer, useServer } from '@/test/fake-server';
import { NodeDatabase } from '@/test/node-sqlite';
import { testRelease } from '@/test/release-fixture';

let db: NodeDatabase;

beforeEach(async () => {
  db = new NodeDatabase();
  await migrate(db);
  await installRelease(db, { ...testRelease(1), sources: [], playbooks: [], resources: [] });
  jest.spyOn(database, 'getDatabase').mockResolvedValue(db);
});

afterEach(() => {
  delete process.env.EXPO_PUBLIC_API_URL;
  jest.restoreAllMocks();
});

const open = (initialUrl: string) => renderRouter('./app', { initialUrl });

it('shows a downloaded guide and the date of the check on Home', async () => {
  useServer(releaseServer(testRelease(2)));
  await open('/');
  expect(await screen.findByText('Offline guides saved: 1')).toBeTruthy();
  expect(screen.getByText(/^Last checked for updates: \w{3} \d{1,2}, \d{4}$/)).toBeTruthy();
});

it('says so when no check has worked yet', async () => {
  useServer(() => Promise.reject(new TypeError('Network request failed')));
  await open('/');
  expect(await screen.findByText('Not checked for updates yet')).toBeTruthy();
  expect(screen.getByText('Offline guide not available yet')).toBeTruthy();
});

it('says nothing about updates without a server', async () => {
  await open('/');
  await act(async () => {});
  expect(screen.queryByText(/for updates/)).toBeNull();
});

it('shows saved steps while the server is slow, and does not swap them while they are read', async () => {
  await installRelease(db, testRelease(2));
  let release = () => {};
  const waiting = new Promise<void>((resolve) => (release = resolve));
  const newer = testRelease(3);
  newer.playbooks[0].steps[0].instruction = 'NEW STEP ONE';
  const answer = releaseServer(newer);
  useServer(async (path) => {
    await waiting;
    return answer(path);
  });
  await open('/emergency/guide/kitchen_fire');
  expect(await screen.findByText('TEST STEP ONE')).toBeTruthy();

  await act(async () => {
    release();
    await jest.advanceTimersByTimeAsync(100);
  });
  const active = await db.getFirstAsync('SELECT active_version FROM sync_state');
  expect(active).toEqual({ active_version: 3 });
  expect(screen.getByText('TEST STEP ONE')).toBeTruthy();
  expect(screen.queryByText('NEW STEP ONE')).toBeNull();
});
