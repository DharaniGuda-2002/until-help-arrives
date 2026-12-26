import { isTrustedUrl } from '@/modules/knowledge/trusted-hosts';

import { findSituation, officialSources, scenarioIds } from '../situations';

describe('situations', () => {
  it('registers the six agreed scenario IDs', () => {
    expect([...scenarioIds].sort()).toEqual([
      'carbon_monoxide',
      'extreme_heat',
      'flooding',
      'kitchen_fire',
      'power_outage',
      'severe_storm',
    ]);
  });

  it('has one situation for every scenario ID', () => {
    for (const id of scenarioIds) expect(findSituation(id)?.scenarioId).toBe(id);
  });

  it.each(['medical_emergency', 'gas_leak', 'other_fire'])('%s has no scenario', (id) => {
    expect(findSituation(id)?.scenarioId).toBeNull();
  });

  it.each(['', 'unknown', 'KITCHEN_FIRE', 'constructor', '__proto__', undefined])(
    'does not recognize %p',
    (id) => {
      expect(findSituation(id)).toBeUndefined();
    },
  );
});

describe('official sources', () => {
  it('uses https and exact allowlisted hostnames', () => {
    expect(officialSources.length).toBeGreaterThan(0);
    for (const { url } of officialSources) expect(isTrustedUrl(url)).toBe(true);
  });
});
