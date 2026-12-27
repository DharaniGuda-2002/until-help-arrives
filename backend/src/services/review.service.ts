import { isDeepStrictEqual } from 'node:util';

import type { GuideDraft, KnowledgeRelease, KnowledgeStore, TopicId } from '../types/knowledge.ts';
import { scenarioIds } from '../types/emergency.ts';
import {
  domainOf,
  isCollectableUrl,
  isTrustedUrl,
  organizations,
  pageKey,
} from '../validators/source.validator.ts';

/** The message tells the reviewer what to fix. */
export class ReviewError extends Error {}

type Decision = { state: 'approved' } | { state: 'rejected'; reason: string };

/** Records a decision about the exact text that was reviewed, in a copy of the store. */
export function decide(
  store: KnowledgeStore,
  id: string,
  decision: Decision,
  now: Date,
): KnowledgeStore {
  const candidate = store.candidates.find((item) => item.id === id && item.state === 'pending');
  if (!candidate) throw new ReviewError(`No page with ID ${id} is waiting for review`);
  const isReviewed = (document: KnowledgeStore['documents'][number]) =>
    document.url === candidate.url && document.contentHash === candidate.newHash;
  if (!store.documents.some(isReviewed)) {
    throw new ReviewError(`The text of ${candidate.url} has changed. Search again`);
  }
  return {
    ...store,
    documents: store.documents.map((document) =>
      isReviewed(document) ? { ...document, approvalState: decision.state } : document,
    ),
    candidates: store.candidates.map((item) =>
      item === candidate
        ? {
            ...item,
            state: decision.state,
            reviewedAt: now.toISOString(),
            reason: decision.state === 'rejected' ? decision.reason : null,
          }
        : item,
    ),
  };
}

const linesOf = (text: string) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

export function changedLines(before: string, after: string) {
  const [old, current] = [linesOf(before), linesOf(after)];
  return {
    removed: old.filter((line) => !current.includes(line)),
    added: current.filter((line) => !old.includes(line)),
  };
}

/** Text without Markdown marks, so that a quote can be copied from the page itself. */
const plain = (text: string) =>
  text
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_#>`]/g, '')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();

/** The words of a step: its quotes and nothing else. */
export const instructionOf = ({ evidence }: GuideDraft['steps'][number]) =>
  evidence.map(({ quote }) => plain(quote)).join(' ');

const sourceId = (url: string) => pageKey(url).replace('https://', '');

/**
 * Adds a guide to a copy of the release. Throws unless every step quotes an approved page.
 * The caller must have the owner's approval of the full text.
 */
export function buildRelease(
  scenarioId: TopicId,
  draft: GuideDraft,
  store: KnowledgeStore,
  release: KnowledgeRelease,
  now: Date,
): KnowledgeRelease {
  const today = now.toISOString().slice(0, 10);
  const sources = new Map(release.sources.map((source) => [source.id, source]));

  const toSteps = (steps: GuideDraft['steps'], name: string) =>
    steps.map((step, index) => {
      const where = `${name} ${index + 1}`;
      const sourceIds = step.evidence.map(({ url, quote }) => {
        const id = sourceId(url);
        const page = store.documents.find((document) => sourceId(document.url) === id);
        if (page?.approvalState !== 'approved') {
          throw new ReviewError(`${where}: ${url} is not approved`);
        }
        if (!isTrustedUrl(page.url)) throw new ReviewError(`${where}: ${url} is not on the allowlist`);
        if (!isCollectableUrl(page.url)) {
          throw new ReviewError(`${where}: the terms of ${url} do not allow quoting it`);
        }
        if (!plain(quote) || !plain(page.content).includes(plain(quote))) {
          throw new ReviewError(`${where}: the quote "${quote}" is not on ${url}`);
        }
        sources.set(id, { id, organization: organizations[domainOf(page.url)]!, url: page.url });
        return id;
      });
      return {
        id: `${name}-${index + 1}`,
        order: index + 1,
        instruction: instructionOf(step),
        sourceIds: [...new Set(sourceIds)],
      };
    });

  const steps = toSteps(draft.steps, 'step');
  const avoid = toSteps(draft.avoid, 'avoid');
  const sourceIds = [...new Set([...steps, ...avoid].flatMap((step) => step.sourceIds))];
  const practice = draft.practice.map((question, index) => {
    if (![...steps, ...avoid].some(({ id }) => id === question.stepId)) {
      throw new ReviewError(`question ${index + 1}: there is no ${question.stepId} in this guide`);
    }
    return { id: `question-${index + 1}`, ...question };
  });
  const content = { scenarioId, title: draft.title, steps, avoid, practice, sourceIds };

  const current = release.playbooks.find((playbook) => playbook.scenarioId === scenarioId);
  if (
    current &&
    isDeepStrictEqual({ ...current, ...content }, current) &&
    sourceIds.every((id) =>
      isDeepStrictEqual(sources.get(id), release.sources.find((source) => source.id === id)),
    )
  ) {
    throw new ReviewError(`${scenarioId} is already published with this text`);
  }

  const playbooks = [
    ...release.playbooks.filter((playbook) => playbook !== current),
    { ...content, version: (current?.version ?? 0) + 1, reviewedAt: today },
  ].sort((a, b) => scenarioIds.indexOf(a.scenarioId) - scenarioIds.indexOf(b.scenarioId));
  const used = new Set(playbooks.flatMap((playbook) => playbook.sourceIds));
  return {
    version: release.version + 1,
    publishedAt: today,
    sources: [...sources.values()]
      .filter(({ id }) => used.has(id))
      .sort((a, b) => a.id.localeCompare(b.id)),
    playbooks,
    resources: release.resources,
  };
}

/** Published guides that cite a page whose current text is not approved. */
export function outdatedGuides(release: KnowledgeRelease, store: KnowledgeStore) {
  const isOutdated = (id: string) =>
    store.documents.some(({ url, approvalState }) => sourceId(url) === id && approvalState !== 'approved');
  return release.playbooks
    .map(({ scenarioId, sourceIds }) => ({
      scenarioId,
      urls: release.sources
        .filter(({ id }) => sourceIds.includes(id) && isOutdated(id))
        .map(({ url }) => url),
    }))
    .filter(({ urls }) => urls.length > 0);
}
