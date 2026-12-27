import { useEffect, useState } from 'react';

import * as database from '@/database/database';
import type { ScenarioId } from '@/modules/emergency/situations';

import * as bundled from './bundled-release';
import { onSync } from './knowledge.sync';
import {
  countPlaybooks,
  findInRelease,
  getPlaybook,
  getSyncState,
  type Guide,
} from './playbook.repository';

/** Reads the stored guide. If storage fails, reads the guides that ship with the app. */
export async function loadGuide(scenarioId: ScenarioId): Promise<Guide | null> {
  try {
    return await getPlaybook(await database.getDatabase(), scenarioId);
  } catch {
    return findInRelease(bundled.bundledRelease, scenarioId);
  }
}

/** Undefined while loading, null when there is no approved guide. */
export function useGuide(scenarioId: ScenarioId | null): Guide | null | undefined {
  const [loaded, setLoaded] = useState<{ id: ScenarioId; guide: Guide | null }>();

  useEffect(() => {
    if (!scenarioId) return;
    let current = true;
    loadGuide(scenarioId)
      .catch(() => null)
      .then((guide) => {
        if (current) setLoaded({ id: scenarioId, guide });
      });
    return () => {
      current = false;
    };
  }, [scenarioId]);

  if (!scenarioId) return null;
  return loaded?.id === scenarioId ? loaded.guide : undefined;
}

interface GuideStatus {
  count: number;
  /** The last successful check for updates. Undefined while loading. */
  checkedAt?: string | null;
}

async function loadStatus(): Promise<GuideStatus> {
  try {
    const db = await database.getDatabase();
    return { count: await countPlaybooks(db), checkedAt: (await getSyncState(db)).lastSuccessAt };
  } catch {
    return { count: bundled.bundledRelease.playbooks.length, checkedAt: null };
  }
}

/** The saved guides, refreshed after each check for updates. */
export function useGuideStatus(): GuideStatus {
  const [status, setStatus] = useState<GuideStatus>({ count: 0 });

  useEffect(() => {
    let current = true;
    const refresh = () =>
      loadStatus().then((value) => {
        if (current) setStatus(value);
      });
    refresh();
    const stop = onSync(refresh);
    return () => {
      current = false;
      stop();
    };
  }, []);

  return status;
}
