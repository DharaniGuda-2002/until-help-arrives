import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import {
  buildRelease,
  changedLines,
  decide,
  outdatedGuides,
  ReviewError,
} from '../src/services/review.service.ts';
import {
  emptyStore,
  guideDraft,
  type GuideDraft,
  type KnowledgeRelease,
  type KnowledgeStore,
  type SourceDocument,
} from '../src/types/knowledge.ts';

const now = new Date('2027-01-05T10:00:00Z');
const heat = 'https://www.ready.gov/heat';
const cdc = 'https://www.cdc.gov/heat';
const place: KnowledgeRelease['resources'][number] = {
  id: 'test-hospital',
  name: 'Test Hospital',
  category: 'hospital',
  city: 'raleigh',
  address: '1 Test Street, Raleigh, NC 27601',
  latitude: 35.78,
  longitude: -78.64,
  sourceUrl: 'https://www.wake.gov/test',
  verifiedAt: '2026-01-01',
};
const empty: KnowledgeRelease = {
  version: 1,
  publishedAt: '2026-12-26',
  sources: [],
  playbooks: [],
  resources: [place],
};

const page = (url: string, content: string, approvalState = 'approved') =>
  ({
    url,
    domain: new URL(url).hostname.replace('www.', ''),
    title: 'Page',
    topics: ['extreme_heat'],
    publishedAt: null,
    lastRetrievedAt: '2027-01-01T00:00:00.000Z',
    lastCheckedAt: '2027-01-01T00:00:00.000Z',
    contentHash: 'h1',
    content,
    approvalState,
  }) as SourceDocument;

const store: KnowledgeStore = {
  ...emptyStore(),
  documents: [
    page(heat, '## Tips\n\n* **TEST QUOTE** [one](https://ready.gov/x) of\n  the page.'),
    page(cdc, 'TEST QUOTE two. Don’t do it.'),
  ],
};

// Test data only. The instructions are deliberately not real guidance.
const draft: GuideDraft = {
  title: 'Test guide',
  steps: [
    { evidence: [{ url: heat, quote: 'TEST QUOTE one of the page.' }] },
    {
      evidence: [
        { url: heat, quote: 'one of the page' },
        { url: cdc, quote: 'TEST QUOTE two' },
      ],
    },
  ],
  avoid: [{ evidence: [{ url: cdc, quote: "Don't do it." }] }],
  practice: [
    {
      situation: 'TEST SITUATION',
      question: 'TEST QUESTION',
      options: [
        { title: 'TEST A', description: 'TEST DETAIL A' },
        { title: 'TEST B', description: 'TEST DETAIL B' },
      ],
      answer: 2,
      stepId: 'avoid-1',
    },
  ],
};

const publish = (options: { draft?: GuideDraft; store?: KnowledgeStore; release?: KnowledgeRelease } = {}) =>
  buildRelease('extreme_heat', options.draft ?? draft, options.store ?? store, options.release ?? empty, now);

describe('deciding on a page', () => {
  const pending: KnowledgeStore = {
    ...emptyStore(),
    documents: [page(heat, 'Text', 'pending')],
    candidates: [
      {
        id: 'abc',
        url: heat,
        previousHash: null,
        previousContent: null,
        newHash: 'h1',
        createdAt: '2027-01-01T00:00:00.000Z',
        state: 'pending',
        reviewedAt: null,
        reason: null,
      },
    ],
  };

  it('approves the page and its candidate', () => {
    const result = decide(pending, 'abc', { state: 'approved' }, now);
    expect(result.documents[0]?.approvalState).toBe('approved');
    expect(result.candidates[0]).toMatchObject({
      state: 'approved',
      reviewedAt: now.toISOString(),
      reason: null,
    });
    expect(pending.documents[0]?.approvalState).toBe('pending');
  });

  it('keeps the reason for a rejection', () => {
    const result = decide(pending, 'abc', { state: 'rejected', reason: 'Old page' }, now);
    expect(result.documents[0]?.approvalState).toBe('rejected');
    expect(result.candidates[0]).toMatchObject({ state: 'rejected', reason: 'Old page' });
  });

  it('refuses an unknown page, a second decision and text that changed meanwhile', () => {
    const approve = (from: KnowledgeStore, id = 'abc') => decide(from, id, { state: 'approved' }, now);
    expect(() => approve(pending, 'nope')).toThrow(ReviewError);
    expect(() => approve(approve(pending))).toThrow(ReviewError);
    const changed = {
      ...pending,
      documents: pending.documents.map((document) => ({ ...document, contentHash: 'h2' })),
    };
    expect(() => approve(changed)).toThrow(ReviewError);
  });
});

it('shows only the lines that changed', () => {
  expect(changedLines('Same\nOld\n', 'Same\n\nNew')).toEqual({ removed: ['Old'], added: ['New'] });
});

describe('publishing', () => {
  it('builds a release that the app accepts', async () => {
    const release = publish();
    const path = fileURLToPath(
      new URL('../../mobile/src/modules/knowledge/release.ts', import.meta.url),
    );
    const { validateRelease } = await import(path);
    expect(() => validateRelease(release)).not.toThrow();
    expect(release).toEqual({
      version: 2,
      publishedAt: '2027-01-05',
      sources: [
        { id: 'cdc.gov/heat', organization: 'CDC', url: cdc },
        { id: 'ready.gov/heat', organization: 'Ready.gov', url: heat },
      ],
      playbooks: [
        {
          scenarioId: 'extreme_heat',
          title: 'Test guide',
          version: 1,
          reviewedAt: '2027-01-05',
          steps: [
            { id: 'step-1', order: 1, instruction: 'TEST QUOTE one of the page.', sourceIds: ['ready.gov/heat'] },
            {
              id: 'step-2',
              order: 2,
              instruction: 'one of the page TEST QUOTE two',
              sourceIds: ['ready.gov/heat', 'cdc.gov/heat'],
            },
          ],
          avoid: [{ id: 'avoid-1', order: 1, instruction: "Don't do it.", sourceIds: ['cdc.gov/heat'] }],
          practice: [{ id: 'question-1', ...draft.practice[0] }],
          sourceIds: ['ready.gov/heat', 'cdc.gov/heat'],
        },
      ],
      resources: [place],
    });
  });

  it('replaces only this guide, and drops sources nobody uses', () => {
    const outage = { ...publish().playbooks[0]!, scenarioId: 'power_outage' as const };
    const first = publish({ release: { ...publish(), playbooks: [outage] } });
    expect(first.playbooks.map(({ scenarioId }) => scenarioId)).toEqual(['extreme_heat', 'power_outage']);
    expect(first.playbooks[1]).toEqual(outage);

    const shorter = { ...draft, steps: draft.steps.slice(0, 1), avoid: [], practice: [] };
    const alone = publish({ draft: shorter, release: publish() });
    expect(alone.playbooks[0]?.version).toBe(2);
    expect(alone.version).toBe(3);
    expect(alone.sources.map(({ id }) => id)).toEqual(['ready.gov/heat']);
  });

  it('publishes again when only a practice question changes', () => {
    const practice = [{ ...draft.practice[0]!, answer: 1 }];
    const next = publish({ draft: { ...draft, practice }, release: publish() });
    expect(next.playbooks[0]).toMatchObject({ version: 2, practice: [{ answer: 1 }] });
  });

  it('refuses a practice question about a step that is not in the guide', () => {
    const practice = [{ ...draft.practice[0]!, stepId: 'step-9' }];
    expect(() => publish({ draft: { ...draft, practice } })).toThrow(/there is no step-9/);
  });

  it.each([
    ['an answer that is not an option', { answer: 3 }],
    ['one option', { options: draft.practice[0]!.options.slice(0, 1), answer: 1 }],
    ['the same option twice', { options: Array(2).fill(draft.practice[0]!.options[0]) }],
    ['no question', { question: ' ' }],
  ])('refuses a draft with practice that has %s', (_name, change) => {
    const practice = [{ ...draft.practice[0], ...change }];
    expect(guideDraft.safeParse(draft).success).toBe(true);
    expect(guideDraft.safeParse({ ...draft, practice }).success).toBe(false);
  });

  it('refuses to publish the same guide twice', () => {
    expect(() => publish({ release: publish() })).toThrow(/already published/);
  });

  const withStep = (url: string, quote: string): GuideDraft => ({
    ...draft,
    steps: [{ evidence: [{ url, quote }] }],
  });

  it.each([
    ['a quote that is not on the page', { draft: withStep(heat, 'Made up') }, /quote/],
    ['a quote with other capital letters', { draft: withStep(heat, 'Test quote one') }, /quote/],
    ['a quote with no words', { draft: withStep(heat, ' ** ') }, /quote/],
    ['an unknown page', { draft: withStep('https://ready.gov/other', 'x') }, /not approved/],
    [
      'a page that is not approved',
      { store: { ...store, documents: store.documents.map((d) => ({ ...d, approvalState: 'pending' as const })) } },
      /not approved/,
    ],
    [
      'a page that is not on the allowlist',
      {
        draft: withStep('https://example.com/a', 'Text'),
        store: { ...store, documents: [page('https://example.com/a', 'Text')] },
      },
      /allowlist/,
    ],
    [
      'a page whose terms do not allow quoting it',
      {
        draft: withStep('https://www.redcross.org/a', 'Text'),
        store: { ...store, documents: [page('https://www.redcross.org/a', 'Text')] },
      },
      /terms/,
    ],
  ])('refuses %s', (_name, options, message) => {
    expect(() => publish(options)).toThrow(message);
  });
});

it('names published guides whose source changed since approval', () => {
  const release = publish();
  expect(outdatedGuides(release, store)).toEqual([]);
  const changed = { ...store, documents: [page(heat, 'New', 'pending'), store.documents[1]!] };
  expect(outdatedGuides(release, changed)).toEqual([{ scenarioId: 'extreme_heat', urls: [heat] }]);
});

it('does not accept wording of its own for a step', () => {
  const step = { instruction: 'MY WORDS', evidence: [{ url: heat, quote: 'one of the page' }] };
  expect(guideDraft.safeParse({ ...draft, steps: [step] }).success).toBe(false);
});
