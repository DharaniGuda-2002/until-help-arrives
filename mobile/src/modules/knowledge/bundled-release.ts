import release from '../../../assets/playbooks/release.json';

import type { KnowledgeRelease } from './release';

/** Ships with the app. Add only owner-approved playbooks, and raise the version when it changes. */
export const bundledRelease = release as KnowledgeRelease;
