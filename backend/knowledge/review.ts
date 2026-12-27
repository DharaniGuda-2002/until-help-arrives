// Review pages and publish guides. Runs on the owner's computer only. See backend/README.md.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

import { readRelease, releasePath } from '../src/repositories/release.repository.ts';
import { createFileRepository } from '../src/repositories/source.repository.ts';
import {
  buildRelease,
  changedLines,
  decide,
  instructionOf,
  outdatedGuides,
  ReviewError,
} from '../src/services/review.service.ts';
import { scenarioIds } from '../src/types/emergency.ts';
import { guideDraft } from '../src/types/knowledge.ts';

const pathOf = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const repository = createFileRepository(pathOf('./review/'));

const usage = `npm run review                              what is waiting
npm run review -- show <ID>                 a page, or what changed on it
npm run review -- approve <ID>              approve a page as a source
npm run review -- reject <ID> <reason>      reject a page
npm run review -- publish <guide>           read, approve and publish a guide`;

const loadRelease = () => readRelease(releasePath).release;

function list() {
  const store = repository.load();
  const release = loadRelease();
  const pending = store.candidates.filter(({ state }) => state === 'pending');
  console.log(`Pages waiting for review: ${pending.length}`);
  for (const { id, url, previousHash } of pending) {
    const page = store.documents.find((document) => document.url === url);
    console.log(`  ${id}  ${previousHash ? 'CHANGED' : 'NEW'}  ${page?.title}\n            ${url}`);
  }
  console.log(`\nPublished guides: ${release.playbooks.map((p) => p.scenarioId).join(', ') || 'none'}`);
  for (const { scenarioId, urls } of outdatedGuides(release, store)) {
    console.log(`  Check ${scenarioId}. A source has changed or was rejected: ${urls.join(', ')}`);
  }
  console.log(`\n${usage}`);
}

function show(id: string) {
  const store = repository.load();
  const candidate = store.candidates.find((item) => item.id === id && item.state === 'pending');
  const page = store.documents.find(({ url }) => url === candidate?.url);
  if (!candidate || !page) throw new ReviewError(`No page with ID ${id} is waiting for review`);
  console.log(`${page.title}\n${page.url}\nRetrieved: ${page.lastRetrievedAt}\n`);
  if (candidate.previousContent === null) return console.log(page.content);
  const { removed, added } = changedLines(candidate.previousContent, page.content);
  console.log('Changed since you approved it:\n');
  removed.forEach((line) => console.log(`- ${line}`));
  added.forEach((line) => console.log(`+ ${line}`));
  if (removed.length + added.length === 0) console.log('Only the order or spacing of the text.');
}

function loadDraft(name: string) {
  const scenarioId = scenarioIds.find((id) => id === name);
  if (!scenarioId) throw new ReviewError(`Choose one of: ${scenarioIds.join(', ')}`);
  const path = pathOf(`./guides/${scenarioId}.json`);
  if (!existsSync(path)) throw new ReviewError(`There is no draft yet at ${path}`);
  let json: unknown;
  try {
    json = JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    throw new ReviewError(`${path} is not valid JSON`);
  }
  const draft = guideDraft.safeParse(json);
  if (!draft.success) {
    const problems = draft.error.issues.map((issue) => `  ${issue.path.join('.')}: ${issue.message}`);
    throw new ReviewError(`${path} is not complete:\n${problems.join('\n')}`);
  }
  return { scenarioId, draft: draft.data };
}

async function publish(name: string) {
  const { scenarioId, draft } = loadDraft(name);
  const release = buildRelease(scenarioId, draft, repository.load(), loadRelease(), new Date());

  const print = (steps: typeof draft.steps) =>
    steps.forEach((step, index) => {
      console.log(`\n${index + 1}. ${instructionOf(step)}`);
      step.evidence.forEach(({ url, quote }) => console.log(`   "${quote}"\n   ${url}`));
    });
  console.log(`TITLE: ${draft.title}\n\nSTEPS`);
  print(draft.steps);
  if (draft.avoid.length > 0) console.log('\nWHAT TO AVOID');
  print(draft.avoid);
  if (draft.practice.length > 0) console.log('\nPRACTICE QUESTIONS');
  const { steps, avoid } = release.playbooks.find((playbook) => playbook.scenarioId === scenarioId)!;
  draft.practice.forEach(({ situation, question, options, answer, stepId }, index) => {
    console.log(`\n${index + 1}. ${situation}\n   ${question}`);
    options.forEach(({ title, description }, option) =>
      console.log(`   ${option + 1 === answer ? 'RIGHT' : 'wrong'}  ${title}: ${description}`),
    );
    const step = [...steps, ...avoid].find(({ id }) => id === stepId)!;
    console.log(`   Feedback (${stepId}): ${step.instruction}`);
  });

  if (!process.stdin.isTTY) throw new ReviewError('Publishing needs your typed approval in a terminal');
  const phrase = `approve ${scenarioId}`;
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  prompt.on('SIGINT', () => process.exit(1));
  const answer = await prompt.question(
    `\nPeople will follow these steps in an emergency. To publish them, type "${phrase}": `,
  );
  prompt.close();
  if (answer.trim() !== phrase) throw new ReviewError('Not approved. Nothing was published');

  writeFileSync(releasePath, `${JSON.stringify(release, null, 2)}\n`);
  console.log(
    `\nRelease ${release.version} is saved in ${releasePath}` +
      '\nIt reaches the app when you merge it through a pull request.',
  );
}

const [command, target, ...rest] = process.argv.slice(2);
const reason = rest.join(' ').trim();
try {
  if (!command) list();
  else if (command === 'show' && target) show(target);
  else if (command === 'approve' && target) {
    repository.save(decide(repository.load(), target, { state: 'approved' }, new Date()));
    console.log('Approved as a source. No guide has changed.');
  } else if (command === 'reject' && target && reason) {
    repository.save(decide(repository.load(), target, { state: 'rejected', reason }, new Date()));
    console.log('Rejected.');
  } else if (command === 'publish' && target) await publish(target);
  else throw new ReviewError(`Usage:\n${usage}`);
} catch (error) {
  if (!(error instanceof ReviewError)) throw error;
  console.error(error.message);
  process.exitCode = 1;
}
