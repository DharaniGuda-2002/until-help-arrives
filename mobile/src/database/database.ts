import { openDatabaseAsync } from 'expo-sqlite';

import { bundledRelease } from '@/modules/knowledge/bundled-release';
import { installRelease } from '@/modules/knowledge/playbook.repository';

import { migrate, type Database } from './migrations';

let opening: Promise<Database> | null = null;

async function open(): Promise<Database> {
  const db = await openDatabaseAsync('until-help-arrives.db');
  // Lets a guide open while an update is being saved.
  await db.execAsync('PRAGMA journal_mode = WAL');
  await migrate(db);
  await installRelease(db, bundledRelease);
  return db;
}

/** Opens the database once, with the bundled guides installed. A failed open is retried next time. */
export function getDatabase(): Promise<Database> {
  opening ??= open().catch((error) => {
    opening = null;
    throw error;
  });
  return opening;
}
