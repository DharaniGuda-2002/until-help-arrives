import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import * as database from '@/database/database';
import { migrate } from '@/database/migrations';
import { installRelease } from '@/modules/knowledge/playbook.repository';
import { personalTables } from '@/modules/settings/delete-data';
import { NodeDatabase } from '@/test/node-sqlite';
import { testRelease } from '@/test/release-fixture';

let db: NodeDatabase;

beforeEach(async () => {
  db = new NodeDatabase();
  await migrate(db);
  await installRelease(db, testRelease());
  await db.execAsync(`
    INSERT INTO household_profile VALUES (1, '{"people":3}', 'x');
    INSERT INTO kit_progress VALUES ('water', 1, '2027-01-01');
    INSERT INTO emergency_plan VALUES ('contacts', '{}', 'x');
    INSERT INTO recovery_tasks VALUES (1, 'Call', 0);
    INSERT INTO practice_results VALUES ('kitchen_fire', 'x');
    INSERT INTO app_settings VALUES ('city', 'durham');
    INSERT INTO local_alerts VALUES ('durham', '[]', 'x');`);
  jest.spyOn(database, 'getDatabase').mockResolvedValue(db);
});
afterEach(() => {
  jest.restoreAllMocks();
  delete process.env.EXPO_PUBLIC_API_URL;
});

const open = async (initialUrl: string) => {
  await renderRouter('./app', { initialUrl });
  await act(async () => {});
};
const press = async (role: 'link' | 'button', name: string | RegExp) => {
  await fireEvent.press(screen.getByRole(role, { name }));
  await act(async () => {});
};
const count = async (table: string) =>
  (await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table}`))?.n;
const personalRows = async () => Promise.all(personalTables.map(count));

it.each([
  [/^Privacy and data/, '/settings/privacy'],
  [/^Sources and safety/, '/settings/sources'],
])('has a row in Settings for %s', async (name, path) => {
  await open('/settings');
  await press('link', name);
  expect(screen).toHavePathname(path);
  expect(screen.getByRole('button', { name: 'Get Help Now' })).toBeTruthy();
});

describe('deleting data', () => {
  it('covers every table that is not public content', async () => {
    const tables = await db.getAllAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table'",
    );
    // Add a new table here only if it holds nothing about the user.
    const publicTables = ['local_playbooks', 'local_sources', 'local_resources', 'local_alerts', 'sync_state'];
    expect([...personalTables, ...publicTables].sort()).toEqual(tables.map((t) => t.name).sort());
  });

  it('deletes nothing until the user confirms', async () => {
    await open('/settings/privacy');
    await press('button', 'Delete my data');
    expect(await personalRows()).toEqual(personalTables.map(() => 1));
    await press('button', 'Keep my data');
    expect(screen.queryByRole('button', { name: 'Delete everything' })).toBeNull();
    expect(await personalRows()).toEqual(personalTables.map(() => 1));
  });

  it('deletes everything personal, and keeps guides and alerts', async () => {
    await open('/settings/privacy');
    await press('button', 'Delete my data');
    await press('button', 'Delete everything');
    expect(await personalRows()).toEqual(personalTables.map(() => 0));
    expect(await count('local_playbooks')).toBe(1);
    expect(await count('local_alerts')).toBe(1);
    expect(screen.getByText('Your saved data was deleted from this phone.')).toBeTruthy();
    await screen.unmount();
    await open('/settings/location');
    expect(screen.getByRole('radio', { name: 'Raleigh–Durham', checked: true })).toBeTruthy();
  });

  it('deletes nothing when one part fails, and says so', async () => {
    await open('/settings/privacy');
    await press('button', 'Delete my data');
    const run = db.runAsync.bind(db);
    jest.spyOn(db, 'runAsync').mockImplementation(async (sql, ...params) => {
      if (sql.includes('recovery_tasks')) throw new Error('disk');
      return run(sql, ...params);
    });
    await press('button', 'Delete everything');
    expect(screen.getByRole('alert')).toHaveTextContent(/Nothing was deleted/);
    expect(await personalRows()).toEqual(personalTables.map(() => 1));
  });
});

describe('privacy text', () => {
  it('does not say that descriptions are sent when they are not', async () => {
    await open('/settings/privacy');
    expect(screen.queryByText(/Claude/)).toBeNull();
    expect(screen.getByText(/does not send your descriptions/)).toBeTruthy();
  });

  it('says that descriptions are sent when there is a server', async () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://api.example.test';
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('offline'));
    await open('/settings/privacy');
    expect(screen.getByText(/our server and to Claude/)).toBeTruthy();
    expect(screen.queryByText(/does not send your descriptions/)).toBeNull();
  });
});

describe('sources and safety', () => {
  it('names the sources and review date of each guide', async () => {
    await open('/settings/sources');
    expect(screen.getByText('Test guide v2')).toBeTruthy();
    expect(screen.getByText(/Test Org One, Test Org Two.*Reviewed January 1, 2026/s)).toBeTruthy();
  });

  it('says that the app does not call 911, also without guides', async () => {
    await db.execAsync('DELETE FROM local_playbooks');
    await open('/settings/sources');
    expect(screen.getByText('This app does not call 911')).toBeTruthy();
    expect(screen.getByText('No saved guides yet')).toBeTruthy();
  });
});
