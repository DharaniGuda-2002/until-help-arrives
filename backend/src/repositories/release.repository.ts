import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { knowledgeRelease, type KnowledgeRelease } from '../types/knowledge.ts';

/** The approved release. The app ships with the same file. */
export const releasePath = fileURLToPath(
  new URL('../../../mobile/assets/playbooks/release.json', import.meta.url),
);

export interface PublishedRelease {
  release: KnowledgeRelease;
  /** The exact file. The checksum is only valid for this text. */
  text: string;
  checksum: string;
}

/** Throws if the file is missing or invalid, so a broken deployment does not start. */
export function readRelease(path: string): PublishedRelease {
  const text = readFileSync(path, 'utf8');
  return {
    release: knowledgeRelease.parse(JSON.parse(text)),
    text,
    checksum: createHash('sha256').update(text).digest('hex'),
  };
}
