import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

import { topics } from '../knowledge/topics.ts';
import { guideDraft } from '../src/types/knowledge.ts';
import { isTrustedUrl, pageKey } from '../src/validators/source.validator.ts';

const folder = new URL('../knowledge/guides/', import.meta.url);
const load = (id: string) =>
  guideDraft.parse(JSON.parse(readFileSync(new URL(`${id}.json`, folder), 'utf8')));

it('has a draft for each topic and no others', () => {
  const files = existsSync(folder) ? readdirSync(folder) : [];
  expect(files.sort()).toEqual(topics.map(({ id }) => `${id}.json`).sort());
});

it.each(topics.map((topic) => [topic.id, topic] as const))('checks the %s draft', (id, topic) => {
  const { steps, avoid, practice } = load(id);

  // A page that is not listed might not be fetched, and publishing would stop.
  const listed = topic.pages.map(({ url }) => pageKey(url));
  const quoted = [...steps, ...avoid].flatMap(({ evidence }) => evidence.map(({ url }) => pageKey(url)));
  expect([...new Set(quoted)].sort()).toEqual([...listed].sort());
  expect(topic.pages.every(({ url }) => isTrustedUrl(url))).toBe(true);

  const ids = [...steps.map((_, i) => `step-${i + 1}`), ...avoid.map((_, i) => `avoid-${i + 1}`)];
  expect(practice.length).toBeGreaterThan(0);
  practice.forEach(({ stepId }) => expect(ids).toContain(stepId));
});
