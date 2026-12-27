// Finds official pages for the first guides, for a person to review. Uses Tavily credits,
// so it is only run by hand. Results from the last seven days are reused unless --force is given.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { createFileRepository } from '../src/repositories/source.repository.ts';
import { discover } from '../src/services/discovery.service.ts';
import { createTavily, TavilyError } from '../src/services/tavily.service.ts';
import type { KnowledgeStore, TopicId } from '../src/types/knowledge.ts';
import { createUrlChecker } from '../src/validators/source.validator.ts';
import { topics } from './topics.ts';

const reuseMs = 7 * 24 * 60 * 60 * 1000;
const folder = fileURLToPath(new URL('./review/', import.meta.url));

const apiKey = process.env.TAVILY_API_KEY;
if (!apiKey) {
  console.error('Set TAVILY_API_KEY in backend/.env. See backend/README.md.');
  process.exit(1);
}

const reviewId = (store: KnowledgeStore, url: string) =>
  store.candidates.find((item) => item.url === url && item.state === 'pending')?.id ??
  'already reviewed';

/** Plain text, so that nothing in a page can run or load when it is opened. */
function writeReview(store: KnowledgeStore, id: TopicId) {
  const pages = store.documents.filter((document) => document.topics.includes(id));
  const text = pages.map(
    (page) =>
      `${page.title}\n${page.url}\nPublished: ${page.publishedAt ?? 'unknown'}\n` +
      `Retrieved: ${page.lastRetrievedAt}\nReview ID: ${reviewId(store, page.url)}\n\n${page.content}\n`,
  );
  mkdirSync(folder, { recursive: true });
  writeFileSync(
    `${folder}${id}.txt`,
    `NOT APPROVED GUIDANCE. Copied from official pages for review.\n\n${text.join(`\n${'='.repeat(80)}\n\n`)}`,
  );
}

const repository = createFileRepository(folder);
const tavily = createTavily(apiKey, fetch);
const checkUrl = createUrlChecker(fetch);
const now = new Date();
let credits = 0;

for (const topic of topics) {
  const store = repository.load();
  const last = store.checkedAt[topic.id];
  if (last && now.getTime() - Date.parse(last) < reuseMs && !process.argv.includes('--force')) {
    console.log(`${topic.id}: checked ${last.slice(0, 10)}, not searched again`);
    continue;
  }
  try {
    const { store: next, summary } = await discover(topic, store, { tavily, checkUrl, now });
    repository.save(next);
    writeReview(next, topic.id);
    credits += summary.credits;
    console.log(
      `${topic.id}: ${summary.added.length} new, ${summary.changed.length} changed, ` +
        `${summary.unchanged.length} unchanged, ${summary.rejected.length} rejected`,
    );
    summary.rejected.forEach(({ url, reason }) => console.log(`  rejected: ${url} (${reason})`));
  } catch (error) {
    if (!(error instanceof TavilyError)) throw error;
    console.error(`${topic.id}: ${error.message}. Saved results were not changed.`);
    process.exitCode = 1;
  }
}

console.log(`\nTavily reported ${credits} credits used.\nRead the pages in ${folder}\nThen run: npm run review`);
