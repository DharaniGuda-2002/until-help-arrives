import type { Database, Transaction } from '@/database/migrations';
import type { ScenarioId } from '@/modules/emergency/situations';

import {
  validateRelease,
  type EmergencyPlaybook,
  type EmergencyResource,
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
  const { version, sources, playbooks, resources } = validateRelease(candidate);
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
    for (const resource of resources) {
      await txn.runAsync(
        'INSERT INTO local_resources (release_version, id, content) VALUES (?, ?, ?)',
        version,
        resource.id,
        JSON.stringify(resource),
      );
    }
    await txn.runAsync(
      `INSERT INTO sync_state (id, active_version) VALUES (1, ?)
       ON CONFLICT (id) DO UPDATE SET active_version = excluded.active_version`,
      version,
    );
    await txn.runAsync('DELETE FROM local_playbooks WHERE release_version <> ?', version);
    await txn.runAsync('DELETE FROM local_sources WHERE release_version <> ?', version);
    await txn.runAsync('DELETE FROM local_resources WHERE release_version <> ?', version);
    installed = true;
  });
  return installed;
}

export async function getPlaybook(db: Database, scenarioId: ScenarioId): Promise<Guide | null> {
  // One query, so an update in between cannot separate a guide from its sources.
  const rows = await db.getAllAsync<Source & { content: string }>(
    `SELECT content, id, organization, url FROM local_playbooks
     JOIN local_sources USING (release_version)
     WHERE release_version = (SELECT active_version FROM sync_state) AND scenario_id = ?
     ORDER BY id`,
    scenarioId,
  );
  if (rows.length === 0) return null;
  const playbook = JSON.parse(rows[0].content) as EmergencyPlaybook;
  return {
    playbook,
    sources: rows
      .filter(({ id }) => playbook.sourceIds.includes(id))
      .map(({ id, organization, url }) => ({ id, organization, url })),
  };
}

export async function getResources(db: Database): Promise<EmergencyResource[]> {
  const rows = await db.getAllAsync<{ content: string }>(
    `SELECT content FROM local_resources
     JOIN sync_state ON active_version = release_version`,
  );
  return rows.map(({ content }) => JSON.parse(content) as EmergencyResource);
}

export interface SyncState {
  activeVersion: number;
  lastAttemptAt: string | null;
  /** The last time the server's release was checked, and installed if it was newer. */
  lastSuccessAt: string | null;
}

export async function getSyncState(db: Database): Promise<SyncState> {
  const state = await db.getFirstAsync<SyncState>(
    `SELECT active_version AS activeVersion, last_attempt_at AS lastAttemptAt,
       last_success_at AS lastSuccessAt FROM sync_state WHERE id = 1`,
  );
  return state ? { ...state } : { activeVersion: 0, lastAttemptAt: null, lastSuccessAt: null };
}

export async function recordAttempt(db: Database, time: string): Promise<void> {
  await db.runAsync('UPDATE sync_state SET last_attempt_at = ? WHERE id = 1', time);
}

export async function recordSuccess(db: Database, time: string): Promise<void> {
  await db.runAsync('UPDATE sync_state SET last_success_at = ? WHERE id = 1', time);
}

export async function getPlaybooks(db: Database): Promise<EmergencyPlaybook[]> {
  const rows = await db.getAllAsync<{ content: string }>(
    `SELECT content FROM local_playbooks
     JOIN sync_state ON active_version = release_version ORDER BY scenario_id`,
  );
  return rows.map(({ content }) => JSON.parse(content) as EmergencyPlaybook);
}

export function findInRelease(release: KnowledgeRelease, scenarioId: ScenarioId): Guide | null {
  const { playbooks, sources } = validateRelease(release);
  const playbook = playbooks.find((entry) => entry.scenarioId === scenarioId);
  if (!playbook) return null;
  return { playbook, sources: sources.filter(({ id }) => playbook.sourceIds.includes(id)) };
}
