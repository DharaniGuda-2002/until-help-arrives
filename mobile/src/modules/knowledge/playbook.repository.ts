import type { Database, Transaction } from '@/database/migrations';
import type { ScenarioId } from '@/modules/emergency/situations';

import {
  validateRelease,
  type EmergencyPlaybook,
  type KnowledgeRelease,
  type Source,
} from './release';

export interface Guide {
  playbook: EmergencyPlaybook;
  sources: Source[];
}

async function activeVersion(db: Transaction): Promise<number> {
  const row = await db.getFirstAsync<{ active_version: number }>(
    'SELECT active_version FROM sync_state WHERE id = 1',
  );
  return row?.active_version ?? 0;
}

/** Installs a valid, newer release in one transaction. Returns false if it is not newer. */
export async function installRelease(db: Database, candidate: unknown): Promise<boolean> {
  const { version, sources, playbooks } = validateRelease(candidate);
  let installed = false;
  await db.withExclusiveTransactionAsync(async (txn) => {
    if (version <= (await activeVersion(txn))) return;
    for (const source of sources) {
      await txn.runAsync(
        'INSERT INTO local_sources (release_version, id, organization, url) VALUES (?, ?, ?, ?)',
        version,
        source.id,
        source.organization,
        source.url,
      );
    }
    for (const playbook of playbooks) {
      await txn.runAsync(
        'INSERT INTO local_playbooks (release_version, scenario_id, content) VALUES (?, ?, ?)',
        version,
        playbook.scenarioId,
        JSON.stringify(playbook),
      );
    }
    await txn.runAsync(
      `INSERT INTO sync_state (id, active_version) VALUES (1, ?)
       ON CONFLICT (id) DO UPDATE SET active_version = excluded.active_version`,
      version,
    );
    await txn.runAsync('DELETE FROM local_playbooks WHERE release_version <> ?', version);
    await txn.runAsync('DELETE FROM local_sources WHERE release_version <> ?', version);
    installed = true;
  });
  return installed;
}

export async function getPlaybook(db: Database, scenarioId: ScenarioId): Promise<Guide | null> {
  const row = await db.getFirstAsync<{ release_version: number; content: string }>(
    `SELECT release_version, content FROM local_playbooks
     JOIN sync_state ON active_version = release_version WHERE scenario_id = ?`,
    scenarioId,
  );
  if (!row) return null;
  const playbook = JSON.parse(row.content) as EmergencyPlaybook;
  const sources = await db.getAllAsync<Source>(
    'SELECT id, organization, url FROM local_sources WHERE release_version = ? ORDER BY id',
    row.release_version,
  );
  return { playbook, sources: sources.filter(({ id }) => playbook.sourceIds.includes(id)) };
}

export async function countPlaybooks(db: Database): Promise<number> {
  const row = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) AS count FROM local_playbooks
     JOIN sync_state ON active_version = release_version`,
  );
  return row?.count ?? 0;
}

export function findInRelease(release: KnowledgeRelease, scenarioId: ScenarioId): Guide | null {
  const { playbooks, sources } = validateRelease(release);
  const playbook = playbooks.find((entry) => entry.scenarioId === scenarioId);
  if (!playbook) return null;
  return { playbook, sources: sources.filter(({ id }) => playbook.sourceIds.includes(id)) };
}
