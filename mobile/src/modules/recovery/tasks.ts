import * as database from '@/database/database';

/** Written by the user. The app never suggests tasks. */
export interface RecoveryTask {
  id: number;
  title: string;
  isDone: boolean;
}

// Each function rejects if storage fails.

export async function loadTasks(): Promise<RecoveryTask[]> {
  const db = await database.getDatabase();
  const rows = await db.getAllAsync<{ id: number; title: string; isDone: number }>(
    'SELECT id, title, is_done AS isDone FROM recovery_tasks ORDER BY id',
  );
  return rows.map((row) => ({ ...row, isDone: row.isDone === 1 }));
}

export async function addTask(title: string) {
  const db = await database.getDatabase();
  await db.runAsync('INSERT INTO recovery_tasks (title, is_done) VALUES (?, 0)', title);
}

export async function setTaskDone(id: number, isDone: boolean) {
  const db = await database.getDatabase();
  await db.runAsync('UPDATE recovery_tasks SET is_done = ? WHERE id = ?', isDone ? 1 : 0, id);
}

export async function removeDoneTasks() {
  const db = await database.getDatabase();
  await db.runAsync('DELETE FROM recovery_tasks WHERE is_done = 1');
}
