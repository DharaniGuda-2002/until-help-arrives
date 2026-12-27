import { useEffect, useState } from 'react';

import * as database from '@/database/database';
import { scenarioIds, type ScenarioId } from '@/modules/emergency/situations';
import { loadGuide } from '@/modules/knowledge/guides';
import type { Guide } from '@/modules/knowledge/playbook.repository';
import type { PlaybookStep, PracticeQuestion } from '@/modules/knowledge/release';

const hasQuestions = ({ playbook }: Guide) => playbook.practice.length > 0;

/** Approved guides that have practice questions. Undefined while loading. */
export function usePracticeGuides(): Guide[] | undefined {
  const [guides, setGuides] = useState<Guide[]>();

  useEffect(() => {
    let current = true;
    Promise.all(scenarioIds.map((id) => loadGuide(id).catch(() => null))).then((loaded) => {
      if (!current) return;
      setGuides(loaded.filter((guide) => guide !== null).filter(hasQuestions));
    });
    return () => {
      current = false;
    };
  }, []);

  return guides;
}

/** The approved text that the feedback shows, and who published it. */
export function guidanceFor({ playbook, sources }: Guide, { stepId }: PracticeQuestion) {
  const isAvoid = playbook.avoid.some(({ id }) => id === stepId);
  // The release was checked, so the step exists.
  const step = [...playbook.steps, ...playbook.avoid].find(({ id }) => id === stepId) as PlaybookStep;
  const organizations = sources
    .filter(({ id }) => step.sourceIds.includes(id))
    .map(({ organization }) => organization);
  return { isAvoid, instruction: step.instruction, sourceText: organizations.join(', ') };
}

export const countMatches = (questions: readonly PracticeQuestion[], choices: readonly number[]) =>
  questions.filter(({ answer }, index) => choices[index] === answer).length;

/** Saves only that the scenario was finished. Rejects if storage fails. */
export async function savePractice(scenarioId: ScenarioId) {
  const db = await database.getDatabase();
  await db.runAsync(
    'INSERT OR REPLACE INTO practice_results (scenario_id, finished_at) VALUES (?, ?)',
    scenarioId,
    new Date().toISOString(),
  );
}

/** Whether any scenario was finished. Rejects if storage fails. */
export async function hasPracticed(): Promise<boolean> {
  const db = await database.getDatabase();
  return (await db.getFirstAsync('SELECT 1 FROM practice_results')) !== null;
}
