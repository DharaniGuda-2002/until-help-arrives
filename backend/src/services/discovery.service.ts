import { createHash } from 'node:crypto';

import type { KnowledgeStore, SourceDocument, TopicId, UpdateCandidate } from '../types/knowledge.ts';
import {
  domainOf,
  isCollectableUrl,
  isTrustedUrl,
  normalizeUrl,
  pageKey,
  type CheckUrl,
} from '../validators/source.validator.ts';
import type { Tavily } from './tavily.service.ts';

export interface Topic {
  id: TopicId;
  query: string;
  /** Pages that the guide quotes. They are always fetched, ahead of the search results. */
  pages: readonly { title: string; url: string }[];
}

export interface DiscoverySummary {
  added: string[];
  changed: string[];
  unchanged: string[];
  rejected: { url: string; reason: string }[];
  credits: number;
}

interface Dependencies {
  tavily: Tavily;
  checkUrl: CheckUrl;
  now: Date;
}

const maxPages = 5;
// The app is in English only.
const translation = /^\/(ar|de|es|fr|gu|hi|ht|it|ja|ko|km|pl|pt(-br)?|ru|so|tl|ur|vi|zh(-\w+)?)(\/|$)/i;

const hashOf = (text: string) =>
  createHash('sha256').update(text.replace(/\s+/g, ' ').trim()).digest('hex');

/**
 * Finds trusted pages for a topic and returns an updated copy of the store.
 * New and changed pages become pending candidates. Nothing here approves or publishes.
 */
export async function discover(
  topic: Topic,
  store: KnowledgeStore,
  { tavily, checkUrl, now }: Dependencies,
): Promise<{ store: KnowledgeStore; summary: DiscoverySummary }> {
  const time = now.toISOString();
  const found = await tavily.search(topic.query);
  const summary: DiscoverySummary = {
    added: [],
    changed: [],
    unchanged: [],
    rejected: [],
    credits: found.credits,
  };

  type Page = { url: string; title: string; publishedAt: string | null };
  const results = new Map<string, Page>();
  const listed = topic.pages.map((page) => ({ ...page, publishedAt: null }));
  for (const page of [...listed, ...found.pages]) {
    const url = URL.canParse(page.url) ? normalizeUrl(page.url) : page.url;
    if (!isTrustedUrl(url)) {
      summary.rejected.push({ url, reason: 'not on the allowlist' });
      continue;
    }
    if (!isCollectableUrl(url)) {
      summary.rejected.push({ url, reason: 'its terms do not allow collecting pages' });
      continue;
    }
    const known = results.get(pageKey(url));
    if (known) known.publishedAt ??= page.publishedAt;
    else if (!translation.test(new URL(url).pathname)) results.set(pageKey(url), { ...page, url });
  }

  const pages = new Map<string, Page>();
  for (const page of results.values()) {
    if (pages.size >= Math.max(maxPages, topic.pages.length)) break;
    const checked = await checkUrl(page.url);
    if ('rejected' in checked) summary.rejected.push({ url: page.url, reason: checked.rejected });
    else {
      const url = normalizeUrl(checked.url);
      if (!pages.has(pageKey(url))) pages.set(pageKey(url), { ...page, url });
    }
  }

  const texts = new Map<string, string>();
  if (pages.size > 0) {
    const extracted = await tavily.extract([...pages.values()].map(({ url }) => url));
    summary.credits += extracted.credits;
    for (const { url, text } of extracted.pages) {
      if (URL.canParse(url) && text.trim()) texts.set(pageKey(url), text);
    }
  }

  const documents = new Map(store.documents.map((document) => [pageKey(document.url), document]));
  let candidates = store.candidates;
  for (const [key, page] of pages) {
    const text = texts.get(key);
    if (text === undefined) {
      summary.rejected.push({ url: page.url, reason: 'no text could be read' });
      continue;
    }
    const known = documents.get(key);
    const contentHash = hashOf(text);
    const topics = [...new Set([...(known?.topics ?? []), topic.id])];
    if (known?.contentHash === contentHash) {
      documents.set(key, { ...known, topics, lastCheckedAt: time });
      summary.unchanged.push(known.url);
      continue;
    }

    const document: SourceDocument = {
      url: page.url,
      domain: domainOf(page.url),
      title: page.title,
      topics,
      publishedAt: page.publishedAt,
      lastRetrievedAt: time,
      lastCheckedAt: time,
      contentHash,
      content: text,
      approvalState: 'pending',
    };
    documents.set(key, document);
    // An open candidate still compares with the last approved version.
    const open = candidates.find(
      ({ url, state }) => state === 'pending' && pageKey(url) === key,
    );
    const approved = known?.approvalState === 'approved' ? known : undefined;
    const candidate: UpdateCandidate = {
      id: hashOf(`${key} ${contentHash}`).slice(0, 8),
      url: page.url,
      previousHash: approved?.contentHash ?? open?.previousHash ?? null,
      previousContent: approved?.content ?? open?.previousContent ?? null,
      newHash: contentHash,
      createdAt: time,
      state: 'pending',
      reviewedAt: null,
      reason: null,
    };
    candidates = [...candidates.filter((item) => item !== open), candidate];
    (known ? summary.changed : summary.added).push(page.url);
  }

  return {
    store: {
      documents: [...documents.values()],
      candidates,
      // Without any text, the next run should search again.
      checkedAt: texts.size > 0 ? { ...store.checkedAt, [topic.id]: time } : store.checkedAt,
    },
    summary,
  };
}
