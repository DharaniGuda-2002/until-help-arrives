import * as database from '@/database/database';
import { forgetPosition } from '@/modules/map/location.service';

import { loadSettings } from './settings';

/** Everything the user entered or chose. A test fails if a new table is missing here. */
export const personalTables = [
  'household_profile',
  'emergency_plan',
  'kit_progress',
  'recovery_tasks',
  'practice_results',
  'app_settings',
] as const;

/** Deletes all of it or, if anything fails, none of it. */
export async function deletePersonalData(): Promise<void> {
  const db = await database.getDatabase();
  await db.withExclusiveTransactionAsync(async (txn) => {
    // Overwrites the deleted text in the file instead of only marking it as free.
    await txn.execAsync('PRAGMA secure_delete = ON');
    for (const table of personalTables) await txn.runAsync(`DELETE FROM ${table}`);
  });
  forgetPosition();
  await loadSettings();
}
