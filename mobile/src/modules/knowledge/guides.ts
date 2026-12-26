import { useEffect, useState } from 'react';

import * as database from '@/database/database';
import type { ScenarioId } from '@/modules/emergency/situations';

import * as bundled from './bundled-release';
import { countPlaybooks, findInRelease, getPlaybook, type Guide } from './playbook.repository';

/** Reads the stored guide. If storage fails, reads the guides that ship with the app. */
async function loadGuide(scenarioId: ScenarioId): Promise<Guide | null> {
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

export function useSavedGuideCount(): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let current = true;
    database
      .getDatabase()
      .then(countPlaybooks)
      .catch(() => bundled.bundledRelease.playbooks.length)
      .then((value) => {
        if (current) setCount(value);
      });
    return () => {
      current = false;
    };
  }, []);

  return count;
}
