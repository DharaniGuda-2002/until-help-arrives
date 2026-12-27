import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, it } from 'vitest';

import { createFileRepository } from '../src/repositories/source.repository.ts';
import { emptyStore } from '../src/types/knowledge.ts';

const folder = () => mkdtempSync(join(tmpdir(), 'knowledge-'));
const store = {
  ...emptyStore(),
  checkedAt: { extreme_heat: '2027-01-01T00:00:00.000Z' },
};

it('starts empty, and returns what was saved', () => {
  const path = folder();
  const repository = createFileRepository(path);
  expect(repository.load()).toEqual(emptyStore());
  repository.save(store);
  expect(createFileRepository(path).load()).toEqual(store);
  expect(readdirSync(path)).toEqual(['store.json']);
});

it('refuses a damaged file instead of replacing it', () => {
  const path = folder();
  writeFileSync(join(path, 'store.json'), '{"documents": 1}');
  expect(() => createFileRepository(path).load()).toThrow(/store\.json/);
  expect(readFileSync(join(path, 'store.json'), 'utf8')).toBe('{"documents": 1}');
});

it('reads a file saved before reviews were added', () => {
  const path = folder();
  const candidate = {
    id: 'a',
    url: 'https://ready.gov/heat',
    previousHash: null,
    newHash: 'h',
    createdAt: '2027-01-01T00:00:00.000Z',
    state: 'pending',
  };
  writeFileSync(
    join(path, 'store.json'),
    JSON.stringify({ documents: [], candidates: [candidate], checkedAt: {} }),
  );
  expect(createFileRepository(path).load().candidates).toMatchObject([candidate]);
});
