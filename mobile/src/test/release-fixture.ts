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
        practice: [
          {
            id: 'q1',
            situation: 'TEST SITUATION ONE',
            question: 'TEST QUESTION ONE',
            options: [
              { title: 'TEST OPTION A', description: 'TEST DETAIL A' },
              { title: 'TEST OPTION B', description: 'TEST DETAIL B' },
            ],
            answer: 2,
            stepId: 'b',
          },
          {
            id: 'q2',
            situation: 'TEST SITUATION TWO',
            question: 'TEST QUESTION TWO',
            options: [
              { title: 'TEST OPTION A', description: 'TEST DETAIL A' },
              { title: 'TEST OPTION B', description: 'TEST DETAIL B' },
              { title: 'TEST OPTION C', description: 'TEST DETAIL C' },
            ],
            answer: 3,
            stepId: 'c',
          },
        ],
        sourceIds: ['s1', 's2'],
      },
    ],
    resources: [
      {
        id: 'test-hospital',
        name: 'Test Hospital',
        category: 'hospital',
        city: 'raleigh',
        address: '1 Test Street, Raleigh, NC 27601',
        latitude: 35.78,
        longitude: -78.64,
        phone: '919-555-0100',
        sourceUrl: 'https://www.wake.gov/test-hospital',
        verifiedAt: '2026-01-01',
      },
      {
        id: 'test-cooling',
        name: 'Test Cooling Center',
        category: 'cooling_center',
        city: 'durham',
        address: '2 Test Street, Durham, NC 27701',
        latitude: 35.99,
        longitude: -78.9,
        sourceUrl: 'https://www.dconc.gov/test-cooling',
        verifiedAt: '2026-01-02',
      },
    ],
  };
}
