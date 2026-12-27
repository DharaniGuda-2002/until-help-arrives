import { NodeDatabase } from '@/test/node-sqlite';

import { migrate, migrations } from '../migrations';

const version = async (db: NodeDatabase) =>
  (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))?.user_version;

it('creates the schema and records its version', async () => {
  const db = new NodeDatabase();
  await migrate(db);
  expect(await version(db)).toBe(migrations.length);
  expect(await db.getAllAsync('SELECT * FROM local_playbooks')).toEqual([]);
});

it('runs each migration once and keeps data', async () => {
  const db = new NodeDatabase();
  await migrate(db);
  await db.runAsync("INSERT INTO local_sources VALUES (1, 's', 'Org', 'https://ready.gov/')");
  await migrate(db);
  expect(await db.getAllAsync('SELECT id FROM local_sources')).toHaveLength(1);
});

it('leaves the version unchanged when a migration fails', async () => {
  const db = new NodeDatabase();
  await migrate(db);
  const broken = [...migrations, 'CREATE TABLE extra (id TEXT); NOT VALID SQL;'];
  await expect(migrate(db, broken)).rejects.toThrow();
  expect(await version(db)).toBe(migrations.length);
  await expect(db.getAllAsync('SELECT * FROM extra')).rejects.toThrow();
});

it('keeps the active version when upgrading from the first schema', async () => {
  const db = new NodeDatabase();
  await migrate(db, migrations.slice(0, 1));
  await db.runAsync('INSERT INTO sync_state (id, active_version) VALUES (1, 4)');
  await migrate(db);
  expect({ ...(await db.getFirstAsync<object>('SELECT * FROM sync_state')) }).toEqual({
    id: 1,
    active_version: 4,
    last_attempt_at: null,
    last_success_at: null,
  });
});
