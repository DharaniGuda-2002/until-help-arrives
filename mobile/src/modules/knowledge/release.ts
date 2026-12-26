import { scenarioIds, type ScenarioId } from '@/modules/emergency/situations';

import { isTrustedUrl } from './trusted-hosts';

export interface Source {
  id: string;
  organization: string;
  url: string;
}

export interface PlaybookStep {
  id: string;
  order: number;
  instruction: string;
  sourceIds: string[];
}

export interface EmergencyPlaybook {
  scenarioId: ScenarioId;
  title: string;
  version: number;
  reviewedAt: string;
  steps: PlaybookStep[];
  avoid: PlaybookStep[];
  sourceIds: string[];
}

export interface KnowledgeRelease {
  version: number;
  publishedAt: string;
  sources: Source[];
  playbooks: EmergencyPlaybook[];
}

function check(condition: boolean, problem: string): asserts condition {
  if (!condition) throw new Error(`Invalid release: ${problem}`);
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim() !== '';
const isVersion = (value: unknown) => Number.isInteger(value) && (value as number) >= 1;
const isUnique = (values: unknown[]) => new Set(values).size === values.length;

function isDate(value: unknown): boolean {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function checkSteps(steps: unknown, allowedSources: unknown[], where: string) {
  check(Array.isArray(steps), `${where} is not a list`);
  steps.forEach((step, index) => {
    const name = `${where} ${index + 1}`;
    check(isRecord(step) && isText(step.id), `${name} has no ID`);
    check(step.order === index + 1, `${name} is out of order`);
    check(isText(step.instruction), `${name} has no instruction`);
    check(Array.isArray(step.sourceIds) && step.sourceIds.length > 0, `${name} has no source`);
    check(
      step.sourceIds.every((id) => allowedSources.includes(id)),
      `${name} has an unknown source`,
    );
  });
  check(isUnique(steps.map((step) => step.id)), `${where} IDs repeat`);
}

/** Returns the release unchanged, or throws. One bad entry rejects the whole release. */
export function validateRelease(value: unknown): KnowledgeRelease {
  check(isRecord(value), 'not an object');
  const { version, publishedAt, sources, playbooks } = value;
  check(isVersion(version), 'bad version');
  check(isDate(publishedAt), 'bad publish date');
  check(Array.isArray(sources), 'no source list');
  check(Array.isArray(playbooks), 'no playbook list');

  for (const source of sources) {
    check(isRecord(source) && isText(source.id), 'source without an ID');
    check(isText(source.organization), `source ${source.id} has no organization`);
    check(isText(source.url) && isTrustedUrl(source.url), `source ${source.id} is not trusted`);
  }
  const sourceIds = sources.map((source) => source.id);
  check(isUnique(sourceIds), 'source IDs repeat');

  for (const playbook of playbooks) {
    check(isRecord(playbook), 'playbook is not an object');
    const { scenarioId, steps, avoid } = playbook;
    check(scenarioIds.includes(scenarioId as ScenarioId), `unknown scenario ${scenarioId}`);
    check(isText(playbook.title), `${scenarioId} has no title`);
    check(isVersion(playbook.version), `${scenarioId} has a bad version`);
    check(isDate(playbook.reviewedAt), `${scenarioId} has no valid review date`);
    check(Array.isArray(playbook.sourceIds), `${scenarioId} has no source list`);
    const listed: unknown[] = playbook.sourceIds;
    check(
      isUnique(listed) && listed.every((id) => sourceIds.includes(id)),
      `${scenarioId} has an unknown source`,
    );
    checkSteps(steps, listed, `${scenarioId} step`);
    check((steps as unknown[]).length > 0, `${scenarioId} has no steps`);
    checkSteps(avoid, listed, `${scenarioId} avoid item`);
  }
  check(isUnique(playbooks.map((playbook) => playbook.scenarioId)), 'scenarios repeat');
  return value as unknown as KnowledgeRelease;
}
