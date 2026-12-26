import { findSituation, officialSources, scenarioIds, situations } from '../situations';

// Initial allowlist in docs/SAFETY_AND_PRIVACY.md.
const allowlist = [
  'ready.gov',
  'usfa.fema.gov',
  'fema.gov',
  'cdc.gov',
  'weather.gov',
  'redcross.org',
  'heart.org',
  'ncdps.gov',
  'raleighnc.gov',
  'wake.gov',
  'durhamnc.gov',
  'dconc.gov',
];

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

  it('claims no approved playbook until one exists', () => {
    expect(situations.filter((s) => s.hasApprovedPlaybook)).toEqual([]);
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
    for (const { url } of officialSources) {
      const { protocol, hostname } = new URL(url);
      expect(protocol).toBe('https:');
      expect(allowlist).toContain(hostname.replace(/^www\./, ''));
    }
  });
});
