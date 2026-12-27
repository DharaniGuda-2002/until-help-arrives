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
  previousContent: z.string().nullable().default(null),
  newHash: z.string(),
  createdAt: z.string(),
  state: z.enum(['pending', 'approved', 'rejected']),
  reviewedAt: z.string().nullable().default(null),
  reason: z.string().nullable().default(null),
});

export const knowledgeStore = z.strictObject({
  documents: z.array(sourceDocument),
  candidates: z.array(updateCandidate),
  /** When each topic was last searched. */
  checkedAt: z.partialRecord(topicId, z.string()),
});

const text = z.string().trim().min(1);

/** `evidence` holds exact quotes from approved pages. It is checked, but not sent to the app. */
const draftStep = z.strictObject({
  instruction: text,
  evidence: z.array(z.strictObject({ url: z.url(), quote: text })).min(1),
});

const practiceOption = z.strictObject({ title: text, description: text });

/** A question that the owner approves with the guide. */
const practiceDraft = z
  .strictObject({
    situation: text,
    question: text,
    options: z.array(practiceOption).min(2).max(4),
    /** The number of the option that matches the guide, starting at 1. */
    answer: z.int().min(1),
    /** The step or avoid item that the feedback shows, for example "step-1" or "avoid-2". */
    stepId: text,
  })
  .refine(({ answer, options }) => answer <= options.length, {
    path: ['answer'],
    message: 'must be the number of an option',
  })
  .refine(({ options }) => new Set(options.map(({ title }) => title)).size === options.length, {
    path: ['options'],
    message: 'must have different titles',
  });

/** A guide in knowledge/guides/ that waits for the owner's approval. */
export const guideDraft = z.strictObject({
  title: text,
  steps: z.array(draftStep).min(1),
  avoid: z.array(draftStep),
  practice: z.array(practiceDraft).default([]),
});

const playbookStep = z.strictObject({
  id: z.string(),
  order: z.number(),
  instruction: z.string(),
  sourceIds: z.array(z.string()).min(1),
});

const resource = z.strictObject({
  id: z.string(),
  name: z.string(),
  category: z.enum([
    'hospital',
    'urgent_care',
    'shelter',
    'cooling_center',
    'food_water',
    'community',
  ]),
  city: z.enum(['raleigh', 'durham']),
  address: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  phone: z.string().optional(),
  sourceUrl: z.string(),
  verifiedAt: z.string(),
});

/** The file that ships with the app. mobile/src/modules/knowledge/release.ts checks it again. */
export const knowledgeRelease = z.strictObject({
  version: z.int().min(1),
  publishedAt: z.string(),
  sources: z.array(
    z.strictObject({ id: z.string(), organization: z.string(), url: z.string() }),
  ),
  playbooks: z.array(
    z.strictObject({
      scenarioId: topicId,
      title: z.string(),
      version: z.int().min(1),
      reviewedAt: z.string(),
      steps: z.array(playbookStep).min(1),
      avoid: z.array(playbookStep),
      practice: z.array(
        z.strictObject({
          id: z.string(),
          situation: z.string(),
          question: z.string(),
          options: z.array(practiceOption),
          answer: z.int(),
          stepId: z.string(),
        }),
      ),
      sourceIds: z.array(z.string()),
    }),
  ),
  resources: z.array(resource),
});

export type GuideDraft = z.infer<typeof guideDraft>;
export type KnowledgeRelease = z.infer<typeof knowledgeRelease>;
export type TopicId = z.infer<typeof topicId>;
export type SourceDocument = z.infer<typeof sourceDocument>;
export type UpdateCandidate = z.infer<typeof updateCandidate>;
export type KnowledgeStore = z.infer<typeof knowledgeStore>;

export const emptyStore = (): KnowledgeStore => ({ documents: [], candidates: [], checkedAt: {} });
