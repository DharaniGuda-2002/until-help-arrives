import { expect, it, vi } from 'vitest';

import { discover } from '../src/services/discovery.service.ts';
import type { Tavily } from '../src/services/tavily.service.ts';
import { emptyStore, type KnowledgeStore } from '../src/types/knowledge.ts';
import type { CheckUrl } from '../src/validators/source.validator.ts';

const topic = { id: 'extreme_heat', query: 'extreme heat safety' } as const;
const heat = 'https://www.ready.gov/heat';
const now = new Date('2027-01-01T00:00:00Z');
const later = new Date('2027-02-01T00:00:00Z');

function run(
  options: {
    found?: string[];
    texts?: Record<string, string>;
    checkUrl?: CheckUrl;
    store?: KnowledgeStore;
    now?: Date;
    pages?: { title: string; url: string }[];
  } = {},
) {
  const { found = [heat], texts = { [heat]: 'Drink water.' } } = options;
  const tavily = {
    search: vi.fn<Tavily['search']>(async () => ({
      pages: found.map((url) => ({ title: 'Page', url, publishedAt: null })),
      credits: 1,
    })),
    extract: vi.fn<Tavily['extract']>(async () => ({
      pages: Object.entries(texts).map(([url, text]) => ({ url, text })),
      credits: 1,
    })),
  };
  const checkUrl = options.checkUrl ?? (async (url: string) => ({ url }));
  const store = options.store ?? emptyStore();
  return { tavily, result: discover({ ...topic, pages: options.pages ?? [] }, store, { tavily, checkUrl, now: options.now ?? now }) };
}

it('saves a new page as a pending candidate', async () => {
  const { store, summary } = await run().result;
  expect(summary).toMatchObject({ added: [heat], changed: [], unchanged: [], credits: 2 });
  expect(store.documents).toEqual([
    {
      url: heat,
      domain: 'ready.gov',
      title: 'Page',
      topics: ['extreme_heat'],
      publishedAt: null,
      lastRetrievedAt: now.toISOString(),
      lastCheckedAt: now.toISOString(),
      contentHash: expect.stringMatching(/^[0-9a-f]{64}$/),
      content: 'Drink water.',
      approvalState: 'pending',
    },
  ]);
  expect(store.candidates).toMatchObject([{ url: heat, previousHash: null, state: 'pending' }]);
  expect(store.checkedAt).toEqual({ extreme_heat: now.toISOString() });
});

it('only updates the check time when the text is the same', async () => {
  const first = await run().result;
  const { store, summary } = await run({
    store: first.store,
    texts: { [heat]: '  Drink \n water. ' },
    now: later,
  }).result;
  expect(summary.unchanged).toEqual([heat]);
  expect(store.candidates).toEqual(first.store.candidates);
  expect(store.documents[0]).toMatchObject({
    lastCheckedAt: later.toISOString(),
    lastRetrievedAt: now.toISOString(),
  });
});

it('replaces the open candidate when the text changes again', async () => {
  const first = await run().result;
  const { store, summary } = await run({ store: first.store, texts: { [heat]: 'New text.' } }).result;
  expect(summary.changed).toEqual([heat]);
  expect(store.documents).toHaveLength(1);
  expect(store.documents[0]?.content).toBe('New text.');
  expect(store.candidates).toHaveLength(1);
  // A new ID, so an approval can only be for the text that was read.
  expect(store.candidates[0]?.id).not.toBe(first.store.candidates[0]?.id);
  // Nothing was approved yet, so there is still no earlier version to compare with.
  expect(store.candidates[0]).toMatchObject({
    previousHash: null,
    newHash: store.documents[0]?.contentHash,
  });
});

it('compares a changed page with its approved version and asks for a new review', async () => {
  const { store } = await run().result;
  const approved: KnowledgeStore = {
    ...store,
    documents: store.documents.map((document) => ({ ...document, approvalState: 'approved' })),
    candidates: store.candidates.map((candidate) => ({ ...candidate, state: 'approved' })),
  };
  const next = await run({ store: approved, texts: { [heat]: 'New text.' } }).result;
  expect(next.store.documents[0]?.approvalState).toBe('pending');
  expect(next.store.candidates).toHaveLength(2);
  expect(next.store.candidates[1]).toMatchObject({
    previousHash: store.documents[0]?.contentHash,
    previousContent: 'Drink water.',
    state: 'pending',
  });
});

it('does not change the store it was given', async () => {
  const store = emptyStore();
  await run({ store }).result;
  expect(store).toEqual(emptyStore());
});

it('never requests an untrusted result', async () => {
  const checkUrl = vi.fn<CheckUrl>(async (url) => ({ url }));
  const { tavily, result } = run({ found: ['https://example.com/heat', heat], checkUrl });
  const { summary } = await result;
  expect(checkUrl).toHaveBeenCalledTimes(1);
  expect(tavily.extract).toHaveBeenCalledWith([heat]);
  expect(summary.rejected).toEqual([
    { url: 'https://example.com/heat', reason: 'not on the allowlist' },
  ]);
});

it('visits the same page only once, and skips translations', async () => {
  const { tavily, result } = run({
    found: ['http://ready.gov/heat/', `${heat}?utm_source=x`, heat, 'https://www.ready.gov/es/heat'],
  });
  await result;
  expect(tavily.extract).toHaveBeenCalledWith(['https://ready.gov/heat']);
});

it('merges pages that redirect to the same address', async () => {
  const { tavily, result } = run({
    found: ['https://ready.gov/hot', heat],
    checkUrl: async () => ({ url: heat }),
  });
  await result;
  expect(tavily.extract).toHaveBeenCalledWith([heat]);
});

it('drops a page whose redirect is not trusted, and extracts nothing', async () => {
  const { tavily, result } = run({ checkUrl: async () => ({ rejected: 'redirects to an untrusted address' }) });
  const { store, summary } = await result;
  expect(tavily.extract).not.toHaveBeenCalled();
  expect(store.documents).toEqual([]);
  expect(summary.rejected).toHaveLength(1);
});

it('ignores extracted pages that were not requested', async () => {
  const { store } = await run({ texts: { 'https://example.com/': 'Bad', 'https://ready.gov/other': 'Other' } }).result;
  expect(store.documents).toEqual([]);
});

it('reports a page without text', async () => {
  const { store, summary } = await run({ texts: { [heat]: '  ' } }).result;
  expect(store.documents).toEqual([]);
  expect(summary.rejected).toEqual([{ url: heat, reason: 'no text could be read' }]);
});

it('adds a topic to a page that another topic found', async () => {
  const first = await run().result;
  const outage = { id: 'power_outage', query: 'x', pages: [] } as const;
  const { tavily } = run();
  const { store } = await discover(outage, first.store, { tavily, checkUrl: async (url) => ({ url }), now });
  expect(store.documents[0]?.topics).toEqual(['extreme_heat', 'power_outage']);
});

it('does not count a search as done when no page could be read', async () => {
  const { store } = await run({ checkUrl: async () => ({ rejected: 'could not be reached' }) }).result;
  expect(store.checkedAt).toEqual({});
});

it('always fetches the listed pages, before the ones that were found', async () => {
  const listed = [1, 2, 3, 4, 5, 6].map((n) => ({
    title: `Listed ${n}`,
    url: `https://www.ready.gov/listed-${n}`,
  }));
  const { tavily, result } = run({ pages: listed, found: [heat, listed[0]!.url], texts: { [listed[0]!.url]: 'Text.' } });
  const { store } = await result;
  expect(tavily.extract).toHaveBeenCalledWith(listed.map(({ url }) => url));
  expect(store.documents[0]).toMatchObject({ title: 'Listed 1', url: listed[0]!.url });
});

it('fills the remaining places with found pages', async () => {
  const listed = { title: 'Listed', url: 'https://www.ready.gov/listed' };
  const { tavily, result } = run({ pages: [listed], found: [heat] });
  await result;
  expect(tavily.extract).toHaveBeenCalledWith([listed.url, heat]);
});

it('checks a listed page like any other', async () => {
  const listed = { title: 'Listed', url: 'https://example.com/page' };
  const { summary } = await run({ pages: [listed] }).result;
  expect(summary.rejected).toEqual([{ url: listed.url, reason: 'not on the allowlist' }]);
});

it('never requests a page from a site whose terms do not allow it', async () => {
  const redCross = 'https://www.redcross.org/get-help/heat.html';
  const checkUrl = vi.fn<CheckUrl>(async (url) => ({ url }));
  const { tavily, result } = run({ found: [redCross, heat], checkUrl });
  expect((await result).summary.rejected).toEqual([
    { url: redCross, reason: 'its terms do not allow collecting pages' },
  ]);
  expect(checkUrl).not.toHaveBeenCalledWith(redCross);
  expect(tavily.extract).toHaveBeenCalledWith([heat]);
});
