import { CryptoDigestAlgorithm, digestStringAsync } from 'expo-crypto';

import * as database from '@/database/database';
import { hasServer, request } from '@/modules/emergency/api.client';

import { getSyncState, installRelease, recordAttempt, recordSuccess } from './playbook.repository';

const timeoutMs = 15_000;
const listeners = new Set<() => void>();

/** Calls the listener after every check. Returns a function that stops it. */
export function onSync(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

async function downloadNewer(activeVersion: number): Promise<unknown> {
  const manifest = await request('/knowledge/manifest', timeoutMs, (response) => response.json());
  if (!Number.isInteger(manifest.version)) throw new Error('Invalid manifest');
  if (manifest.version <= activeVersion) return null;

  const text = await request(`/knowledge/updates?since=${activeVersion}`, timeoutMs, (response) =>
    response.text(),
  );
  if ((await digestStringAsync(CryptoDigestAlgorithm.SHA256, text)) !== manifest.checksum) {
    throw new Error('Wrong checksum');
  }
  const release = JSON.parse(text);
  if (release.version !== manifest.version) throw new Error('Wrong version');
  return release;
}

/** Saves a newer approved release if there is one. Never rejects: saved guides stay in use. */
export async function syncGuides(): Promise<void> {
  if (!hasServer()) return;
  try {
    const db = await database.getDatabase();
    await recordAttempt(db, new Date().toISOString());
    const { activeVersion } = await getSyncState(db);
    const release = await downloadNewer(activeVersion);
    if (release) await installRelease(db, release);
    await recordSuccess(db, new Date().toISOString());
  } catch {
    // The next launch tries again.
  }
  listeners.forEach((listener) => listener());
}
