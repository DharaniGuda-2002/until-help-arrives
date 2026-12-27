import { scenarioIds, type ScenarioId } from '@/modules/emergency/situations';

import { isPlaceSource, isTrustedUrl } from './trusted-hosts';

export interface Source {
  id: string;
  organization: string;
  url: string;
}

/** Each organization once. A step can cite two pages of the same one. */
export const organizationNames = (sources: readonly Source[]) =>
  [...new Set(sources.map(({ organization }) => organization))].join(', ');

export interface PlaybookStep {
  id: string;
  order: number;
  instruction: string;
  sourceIds: string[];
}

/** Approved together with its guide. */
export interface PracticeQuestion {
  id: string;
  situation: string;
  question: string;
  options: { title: string; description: string }[];
  /** The number of the option that matches the guide, starting at 1. */
  answer: number;
  /** The step or avoid item that the feedback shows. */
  stepId: string;
}

export interface EmergencyPlaybook {
  scenarioId: ScenarioId;
  title: string;
  version: number;
  reviewedAt: string;
  steps: PlaybookStep[];
  avoid: PlaybookStep[];
  practice: PracticeQuestion[];
  sourceIds: string[];
}

export const cities = ['raleigh', 'durham'] as const;
export const resourceCategories = [
  'hospital',
  'urgent_care',
  'shelter',
  'cooling_center',
  'food_water',
  'community',
] as const;

export type City = (typeof cities)[number];
export type ResourceCategory = (typeof resourceCategories)[number];

/** A verified place. Whether it is open now is never known from saved data. */
export interface EmergencyResource {
  id: string;
  name: string;
  category: ResourceCategory;
  city: City;
  address: string;
  latitude: number;
  longitude: number;
  /** Shown as text only, for example "919-555-0100". */
  phone?: string;
  sourceUrl: string;
  verifiedAt: string;
}

export interface KnowledgeRelease {
  version: number;
  publishedAt: string;
  sources: Source[];
  playbooks: EmergencyPlaybook[];
  resources: EmergencyResource[];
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

const isBetween = (value: unknown, low: number, high: number) =>
  typeof value === 'number' && value >= low && value <= high;

function checkResources(resources: unknown) {
  check(Array.isArray(resources), 'no place list');
  for (const place of resources) {
    check(isRecord(place) && isText(place.id), 'place without an ID');
    const { id } = place;
    check(isText(place.name), `place ${id} has no name`);
    check(isText(place.address), `place ${id} has no address`);
    check(
      resourceCategories.includes(place.category as ResourceCategory),
      `place ${id} has an unknown category`,
    );
    check(cities.includes(place.city as City), `place ${id} has an unknown city`);
    // Around Raleigh and Durham. Catches swapped or mistyped numbers.
    check(
      isBetween(place.latitude, 35.4, 36.4) && isBetween(place.longitude, -79.3, -78.2),
      `place ${id} is outside the area`,
    );
    check(
      place.phone === undefined ||
        (typeof place.phone === 'string' && /^\d{3}-\d{3}-\d{4}$/.test(place.phone)),
      `place ${id} has a bad phone number`,
    );
    check(isText(place.sourceUrl) && isPlaceSource(place.sourceUrl), `place ${id} is not trusted`);
    check(isDate(place.verifiedAt), `place ${id} has no valid verification date`);
  }
  check(isUnique(resources.map((place) => place.id)), 'place IDs repeat');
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

function checkPractice(practice: unknown, stepIds: unknown[], where: string) {
  check(Array.isArray(practice), `${where} has no practice list`);
  practice.forEach((item, index) => {
    const name = `${where} practice question ${index + 1}`;
    check(isRecord(item) && isText(item.id), `${name} has no ID`);
    check(isText(item.situation) && isText(item.question), `${name} has no text`);
    const { options } = item;
    check(Array.isArray(options) && isBetween(options.length, 2, 4), `${name} needs 2 to 4 options`);
    check(
      options.every((option) => isRecord(option) && isText(option.title) && isText(option.description)),
      `${name} has an option without text`,
    );
    check(isUnique(options.map(({ title }) => title)), `${name} repeats an option`);
    check(
      Number.isInteger(item.answer) && isBetween(item.answer, 1, options.length),
      `${name} has no valid answer`,
    );
    check(
      stepIds.filter((id) => id === item.stepId).length === 1,
      `${name} does not point to one step`,
    );
  });
  check(isUnique(practice.map(({ id }) => id)), `${where} practice IDs repeat`);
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
    const stepIds = [...(steps as PlaybookStep[]), ...(avoid as PlaybookStep[])].map(({ id }) => id);
    checkPractice(playbook.practice, stepIds, `${scenarioId}`);
  }
  check(isUnique(playbooks.map((playbook) => playbook.scenarioId)), 'scenarios repeat');
  checkResources(value.resources);
  return value as unknown as KnowledgeRelease;
}
