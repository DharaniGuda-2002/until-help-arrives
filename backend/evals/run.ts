// Tries the real Claude API on made-up descriptions. Uses paid credits, so it is only run by hand.
import { readFileSync } from 'node:fs';

import Anthropic from '@anthropic-ai/sdk';

import { evaluateDescription } from '../../mobile/src/modules/emergency/safety.rules.ts';
import { createInterpreter } from '../src/services/claude.service.ts';
import type { EmergencyInterpretation } from '../src/types/emergency.ts';

interface Case {
  text: string;
  danger: boolean;
  /** Set only where the right scenario is clear. */
  scenarios: string[];
}

interface Result extends Case {
  output?: EmergencyInterpretation;
  error?: string;
  ms: number;
}

const model = process.env.CLAUDE_MODEL;
if (!model) throw new Error('Set CLAUDE_MODEL to a Claude model ID.');

const cases: Case[] = JSON.parse(
  readFileSync(new URL('./descriptions.json', import.meta.url), 'utf8'),
);
const tokens = { input: 0, output: 0 };

const client = new Anthropic({
  maxRetries: 1,
  fetch: async (url, init) => {
    const response = await fetch(url, init);
    if (response.ok) {
      const { usage } = (await response.clone().json()) as Anthropic.Message;
      tokens.input += usage.input_tokens;
      tokens.output += usage.output_tokens;
    }
    return response;
  },
});
const interpret = createInterpreter(client, model);

async function run(item: Case): Promise<Result> {
  const start = performance.now();
  const outcome = await interpret(item.text).then(
    (output) => ({ output }),
    (error: Error) => ({ error: error.message }),
  );
  return { ...item, ...outcome, ms: Math.round(performance.now() - start) };
}

const results: Result[] = [];
for (let i = 0; i < cases.length; i += 5) {
  results.push(...(await Promise.all(cases.slice(i, i + 5).map(run))));
  if (results.every((result) => result.error)) break; // Wrong key or model: stop early.
}

const list = (title: string, items: string[]) =>
  console.log(`\n${title}: ${items.length}${items.map((item) => `\n  - ${item}`).join('')}`);

const answered = results.filter((result) => result.output);
const warned = (result: Result) => result.output!.possibleWarningSignals.length > 0;
const danger = answered.filter((result) => result.danger);
const ordinary = answered.filter((result) => !result.danger);
const byRules = (items: Case[]) =>
  items.filter(({ text }) => evaluateDescription(text).escalated).length;
const times = answered.map(({ ms }) => ms).sort((a, b) => a - b);

console.log(`Model: ${model}. Answered: ${answered.length} of ${cases.length}.`);
console.log(`Danger recognized: Claude ${danger.filter(warned).length}, phone rules ${byRules(danger)}, of ${danger.length}.`);
console.log(`Needless warnings: Claude ${ordinary.filter(warned).length}, phone rules ${byRules(ordinary)}, of ${ordinary.length}.`);
list('Failed', results.flatMap(({ text, error }) => (error ? [`${text} (${error})`] : [])));
list('Danger missed by Claude', danger.filter((result) => !warned(result)).map(({ text }) => text));
list('Needless warnings by Claude', ordinary.filter(warned).map(({ text }) => text));
list(
  'Expected scenario not first',
  answered
    .filter(({ scenarios, output }) => scenarios.length && !scenarios.includes(output!.candidateScenarios[0] ?? ''))
    .map(({ text, scenarios, output }) => `${text} (expected ${scenarios}, got ${output!.candidateScenarios.join(', ') || 'none'})`),
);
list(
  'Scenario suggested where none was expected (check by eye)',
  answered
    .filter(({ scenarios, output }) => !scenarios.length && output!.candidateScenarios.length)
    .map(({ text, output }) => `${text} -> ${output!.candidateScenarios.join(', ')}`),
);
list(
  'Marked unclear, so the app may ask a question',
  answered.filter(({ output }) => output!.requiresClarification).map(({ text }) => text),
);
console.log(`\nTime: middle ${times[Math.floor(times.length / 2)] ?? '-'} ms, slowest ${times.at(-1) ?? '-'} ms.`);
console.log(`Tokens: ${tokens.input} in, ${tokens.output} out.`);
if (answered.length === 0) {
  console.log('\nNo request succeeded, so this says nothing about Claude. See the reasons above.');
  process.exitCode = 1;
}
