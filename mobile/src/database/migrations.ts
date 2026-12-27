type Value = string | number | null;

/** The parts of expo-sqlite the app uses. */
export interface Transaction {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, ...params: Value[]): Promise<unknown>;
  getFirstAsync<T>(sql: string, ...params: Value[]): Promise<T | null>;
}

export interface Database extends Transaction {
  getAllAsync<T>(sql: string, ...params: Value[]): Promise<T[]>;
  withExclusiveTransactionAsync(task: (txn: Transaction) => Promise<void>): Promise<void>;
}

/** Append only. Entry N upgrades the database from version N to N + 1. */
export const migrations: readonly string[] = [
  `CREATE TABLE local_playbooks (
     release_version INTEGER NOT NULL,
     scenario_id TEXT NOT NULL,
     content TEXT NOT NULL,
     PRIMARY KEY (release_version, scenario_id)
   );
   CREATE TABLE local_sources (
     release_version INTEGER NOT NULL,
     id TEXT NOT NULL,
     organization TEXT NOT NULL,
     url TEXT NOT NULL,
     PRIMARY KEY (release_version, id)
   );
   CREATE TABLE sync_state (
     id INTEGER PRIMARY KEY CHECK (id = 1),
     active_version INTEGER NOT NULL
   );`,
  `ALTER TABLE sync_state ADD COLUMN last_attempt_at TEXT;
   ALTER TABLE sync_state ADD COLUMN last_success_at TEXT;`,
  `CREATE TABLE local_resources (
     release_version INTEGER NOT NULL,
     id TEXT NOT NULL,
     content TEXT NOT NULL,
     PRIMARY KEY (release_version, id)
   );`,
  `CREATE TABLE local_alerts (
     city TEXT PRIMARY KEY,
     content TEXT NOT NULL,
     checked_at TEXT NOT NULL
   );`,
  `CREATE TABLE household_profile (
     id INTEGER PRIMARY KEY CHECK (id = 1),
     content TEXT NOT NULL,
     updated_at TEXT NOT NULL
   );`,
  `CREATE TABLE kit_progress (
     item_id TEXT PRIMARY KEY,
     is_checked INTEGER NOT NULL,
     changed_at TEXT NOT NULL
   );`,
  `CREATE TABLE emergency_plan (
     section TEXT PRIMARY KEY,
     content TEXT NOT NULL,
     updated_at TEXT NOT NULL
   );`,
  `CREATE TABLE recovery_tasks (
     id INTEGER PRIMARY KEY,
     title TEXT NOT NULL,
     is_done INTEGER NOT NULL
   );`,
  `CREATE TABLE practice_results (
     scenario_id TEXT PRIMARY KEY,
     finished_at TEXT NOT NULL
   );`,
  `CREATE TABLE app_settings (
     name TEXT PRIMARY KEY,
     value TEXT NOT NULL
   );`,
];

export async function migrate(db: Database, list = migrations): Promise<void> {
  await db.withExclusiveTransactionAsync(async (txn) => {
    const row = await txn.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    const current = row?.user_version ?? 0;
    if (current >= list.length) return;
    for (const sql of list.slice(current)) await txn.execAsync(sql);
    await txn.execAsync(`PRAGMA user_version = ${list.length}`);
  });
}
