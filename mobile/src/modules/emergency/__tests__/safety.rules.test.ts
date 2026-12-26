import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  escalateSituation,
  evaluateDescription,
  noEscalation,
  raiseEscalation,
  signalIds,
} from '../safety.rules';
import { situations } from '../situations';

// Shared with the backend, which must run the same rules (ADR 0003).
const fixtures = JSON.parse(
  readFileSync(join(__dirname, '../../../../../shared/safety-fixtures.json'), 'utf8'),
) as { escalate: { text: string; signals: string[] }[]; doNotEscalate: string[] };

it.each(fixtures.escalate)('escalates "$text"', ({ text, signals }) => {
  const result = evaluateDescription(text);
  expect(result.escalated).toBe(true);
  expect(result.signals).toEqual(expect.arrayContaining(signals));
});

it.each(fixtures.doNotEscalate)('does not escalate "%s"', (text) => {
  expect(evaluateDescription(text)).toEqual(noEscalation);
});

it('has a fixture for every signal except the picker-only one', () => {
  const covered = new Set(fixtures.escalate.flatMap(({ signals }) => signals));
  expect(signalIds.filter((id) => !covered.has(id))).toEqual(['medical_emergency']);
});

it.each([
  ['capitals', 'MY DAD CANNOT BREATHE'],
  ['curly apostrophes', 'he can’t breathe'],
  ['no apostrophes', 'he cant breathe'],
  ['line breaks', 'he can not\nbreathe'],
  ['punctuation', 'he can’t... breathe!!'],
  ['invisible characters', 'he can\u200Bt brea\u200Bthe'],
  ['accents', 'he can’t bréathe'],
])('ignores %s', (_, text) => {
  expect(evaluateDescription(text).signals).toEqual(['breathing']);
});

it('finds a sign at the end of a very long description quickly', () => {
  const start = Date.now();
  const text = `${'we are not sure what the water is doing '.repeat(2000)} he cannot breathe`;
  expect(evaluateDescription(text).signals).toContain('breathing');
  expect(Date.now() - start).toBeLessThan(2000);
});

it('does not crash on text it cannot read', () => {
  expect(evaluateDescription('火事 🔥')).toEqual(noEscalation);
});

describe('raiseEscalation', () => {
  const fire = evaluateDescription('fire');

  it('is never lowered by later information', () => {
    expect(raiseEscalation(fire, noEscalation)).toEqual(fire);
    expect(raiseEscalation(fire, evaluateDescription('everything is fine now'))).toEqual(fire);
  });

  it('is raised by later information and keeps every signal once', () => {
    expect(raiseEscalation(noEscalation, fire)).toEqual(fire);
    const both = raiseEscalation(fire, evaluateDescription('smoke, and he cannot breathe'));
    expect([...both.signals].sort()).toEqual(['breathing', 'fire']);
  });

  it('does not change its inputs', () => {
    raiseEscalation(noEscalation, fire);
    expect(noEscalation).toEqual({ escalated: false, signals: [] });
  });
});

it('escalates exactly the high-risk situations in the picker', () => {
  expect(situations.filter(({ id }) => escalateSituation(id).escalated).map(({ id }) => id)).toEqual(
    ['kitchen_fire', 'other_fire', 'carbon_monoxide', 'medical_emergency', 'gas_leak'],
  );
});
