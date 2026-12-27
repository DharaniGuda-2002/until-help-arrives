import { migrate } from '@/database/migrations';
import { NodeDatabase } from '@/test/node-sqlite';
import { testRelease } from '@/test/release-fixture';

import { getPlaybook, getPlaybooks, getResources, installRelease } from '../playbook.repository';

let db: NodeDatabase;

beforeEach(async () => {
  db = new NodeDatabase();
  await migrate(db);
});

const title = async () => (await getPlaybook(db, 'kitchen_fire'))?.playbook.title;

it('has no playbooks before a release is installed', async () => {
  expect(await getPlaybook(db, 'kitchen_fire')).toBeNull();
  expect(await getPlaybooks(db)).toHaveLength(0);
});

it('returns the stored playbook with its sources', async () => {
  expect(await installRelease(db, testRelease())).toBe(true);
  const { playbooks, sources } = testRelease();
  expect(await getPlaybook(db, 'kitchen_fire')).toEqual({ playbook: playbooks[0], sources });
  expect(await getPlaybook(db, 'flooding')).toBeNull();
  expect(await getPlaybooks(db)).toHaveLength(1);
});

it('returns the stored places', async () => {
  expect(await getResources(db)).toEqual([]);
  await installRelease(db, testRelease());
  expect(await getResources(db)).toEqual(
    expect.arrayContaining(testRelease().resources),
  );
});

it('replaces an older release completely', async () => {
  await installRelease(db, testRelease(2));
  expect(await installRelease(db, testRelease(3))).toBe(true);
  expect(await title()).toBe('Test guide v3');
  expect(await db.getAllAsync('SELECT * FROM local_playbooks')).toHaveLength(1);
  expect(await db.getAllAsync('SELECT * FROM local_sources')).toHaveLength(2);
  expect(await getResources(db)).toHaveLength(2);
});

it.each([1, 2])('ignores version %i when 2 is active', async (version) => {
  await installRelease(db, testRelease(2));
  expect(await installRelease(db, { ...testRelease(version), playbooks: [] })).toBe(false);
  expect(await title()).toBe('Test guide v2');
});

it('rejects an invalid release and keeps the previous one', async () => {
  await installRelease(db, testRelease(2));
  const bad = testRelease(3);
  bad.playbooks[0].steps[0].sourceIds = [];
  await expect(installRelease(db, bad)).rejects.toThrow(/Invalid release/);
  expect(await title()).toBe('Test guide v2');
});

it.each(['local_playbooks', 'local_sources', 'local_resources', 'sync_state'])(
  'rolls back when writing %s fails',
  async (table) => {
    await installRelease(db, testRelease(2));
    await db.execAsync(
      `CREATE TRIGGER stop_i BEFORE INSERT ON ${table} BEGIN SELECT RAISE(ABORT, 'disk'); END;
       CREATE TRIGGER stop_u BEFORE UPDATE ON ${table} BEGIN SELECT RAISE(ABORT, 'disk'); END;`,
    );
    await expect(installRelease(db, testRelease(3))).rejects.toThrow('disk');
    expect(await title()).toBe('Test guide v2');
    expect(await db.getAllAsync('SELECT * FROM local_sources')).toHaveLength(2);
  },
);
