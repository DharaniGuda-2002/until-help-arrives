import { useEffect, useState } from 'react';

import * as database from '@/database/database';
import { scenarioIds, type ScenarioId } from '@/modules/emergency/situations';

import * as bundled from './bundled-release';
import { onSync } from './knowledge.sync';
import {
  findInRelease,
  getPlaybook,
  getPlaybooks,
  getSyncState,
  type Guide,
} from './playbook.repository';
import type { EmergencyPlaybook } from './release';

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

/** Every saved guide with its sources, in a fixed order. Undefined while loading. */
export function useSavedGuides(): Guide[] | undefined {
  const [guides, setGuides] = useState<Guide[]>();

  useEffect(() => {
    let current = true;
    Promise.all(scenarioIds.map((id) => loadGuide(id).catch(() => null))).then((loaded) => {
      if (current) setGuides(loaded.filter((guide) => guide !== null));
    });
    return () => {
      current = false;
    };
  }, []);

  return guides;
}

interface GuideStatus {
  /** Undefined while loading. */
  playbooks?: EmergencyPlaybook[];
  /** The last successful check for updates. Undefined while loading. */
  checkedAt?: string | null;
}

async function loadStatus(): Promise<GuideStatus> {
  try {
    const db = await database.getDatabase();
    return { playbooks: await getPlaybooks(db), checkedAt: (await getSyncState(db)).lastSuccessAt };
  } catch {
    return { playbooks: bundled.bundledRelease.playbooks, checkedAt: null };
  }
}

export function updateText(checkedAt: string | null): string {
  if (!checkedAt) return 'Not checked for updates yet';
  const date = new Date(checkedAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return `Last checked for updates: ${date}`;
}

/** The saved guides, refreshed after each check for updates. */
export function useGuideStatus(): GuideStatus {
  const [status, setStatus] = useState<GuideStatus>({});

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
