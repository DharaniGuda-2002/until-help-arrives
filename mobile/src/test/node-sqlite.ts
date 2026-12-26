import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

/** The parts of the expo-sqlite API the app uses, on an in-memory database. */
export class NodeDatabase {
  private readonly db = new DatabaseSync(':memory:');

  async execAsync(sql: string) {
    this.db.exec(sql);
  }

  async runAsync(sql: string, ...params: SQLInputValue[]) {
    this.db.prepare(sql).run(...params);
  }

  async getFirstAsync<T>(sql: string, ...params: SQLInputValue[]) {
    return (this.db.prepare(sql).get(...params) as T | undefined) ?? null;
  }

  async getAllAsync<T>(sql: string, ...params: SQLInputValue[]) {
    return this.db.prepare(sql).all(...params) as T[];
  }

  async withExclusiveTransactionAsync(task: (txn: this) => Promise<void>) {
    this.db.exec('BEGIN EXCLUSIVE');
    try {
      await task(this);
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }
}

export async function openDatabaseAsync() {
  return new NodeDatabase();
}
