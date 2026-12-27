import { z } from 'zod';

import { scenarioIds } from './emergency.ts';

const topicId = z.enum(scenarioIds);

/** A page from a trusted source. Its text is material for a reviewer, never guidance by itself. */
const sourceDocument = z.strictObject({
  url: z.string(),
  domain: z.string(),
  title: z.string(),
  topics: z.array(topicId),
  publishedAt: z.string().nullable(),
  lastRetrievedAt: z.string(),
  lastCheckedAt: z.string(),
  contentHash: z.string(),
  content: z.string(),
  approvalState: z.enum(['pending', 'approved', 'rejected']),
});

/** A new or changed page that waits for a human review. */
const updateCandidate = z.strictObject({
  id: z.string(),
  url: z.string(),
  /** The last approved version, or null if there is none. */
  previousHash: z.string().nullable(),
  newHash: z.string(),
  createdAt: z.string(),
  state: z.enum(['pending', 'approved', 'rejected']),
});

export const knowledgeStore = z.strictObject({
  documents: z.array(sourceDocument),
  candidates: z.array(updateCandidate),
  /** When each topic was last searched. */
  checkedAt: z.partialRecord(topicId, z.string()),
});

export type TopicId = z.infer<typeof topicId>;
export type SourceDocument = z.infer<typeof sourceDocument>;
export type UpdateCandidate = z.infer<typeof updateCandidate>;
export type KnowledgeStore = z.infer<typeof knowledgeStore>;

export const emptyStore = (): KnowledgeStore => ({ documents: [], candidates: [], checkedAt: {} });
