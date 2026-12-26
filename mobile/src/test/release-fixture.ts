import type { KnowledgeRelease } from '@/modules/knowledge/release';

/** Test data only. The instructions are deliberately not real guidance. */
export function testRelease(version = 2): KnowledgeRelease {
  return {
    version,
    publishedAt: '2026-01-02',
    sources: [
      { id: 's1', organization: 'Test Org One', url: 'https://www.ready.gov/test-one' },
      { id: 's2', organization: 'Test Org Two', url: 'https://www.usfa.fema.gov/test-two' },
    ],
    playbooks: [
      {
        scenarioId: 'kitchen_fire',
        title: `Test guide v${version}`,
        version: 1,
        reviewedAt: '2026-01-01',
        steps: [
          { id: 'a', order: 1, instruction: 'TEST STEP ONE', sourceIds: ['s1'] },
          { id: 'b', order: 2, instruction: 'TEST STEP TWO', sourceIds: ['s1', 's2'] },
        ],
        avoid: [{ id: 'c', order: 1, instruction: 'TEST AVOID', sourceIds: ['s2'] }],
        sourceIds: ['s1', 's2'],
      },
    ],
  };
}
