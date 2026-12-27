import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { emptyStore, knowledgeStore, type KnowledgeStore } from '../types/knowledge.ts';

export interface SourceRepository {
  load: () => KnowledgeStore;
  save: (store: KnowledgeStore) => void;
}

/** Local storage for running by hand. Firestore replaces it with the review workflow. */
export function createFileRepository(folder: string): SourceRepository {
  const path = join(folder, 'store.json');
  return {
    load() {
      if (!existsSync(path)) return emptyStore();
      try {
        return knowledgeStore.parse(JSON.parse(readFileSync(path, 'utf8')));
      } catch {
        throw new Error(`${path} is damaged. Move it away to start again.`);
      }
    },
    save(store) {
      mkdirSync(folder, { recursive: true });
      // Renaming is atomic, so an interrupted run keeps the previous file.
      writeFileSync(`${path}.tmp`, JSON.stringify(store, null, 2));
      renameSync(`${path}.tmp`, path);
    },
  };
}
