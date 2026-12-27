import { testRelease } from '@/test/release-fixture';

import { bundledRelease } from '../bundled-release';
import { validateRelease, type EmergencyPlaybook } from '../release';

// The real one, not the empty stand-in from jest.setup.ts.
jest.unmock('@/modules/knowledge/bundled-release');

type Mutable = ReturnType<typeof testRelease>;

it('accepts a valid release', () => {
  expect(validateRelease(testRelease())).toEqual(testRelease());
});

it.each<[string, (r: Mutable) => void]>([
  ['a version below 1', (r) => (r.version = 0)],
  ['a fractional version', (r) => (r.version = 1.5)],
  ['an invalid publish date', (r) => (r.publishedAt = 'yesterday')],
  ['an impossible date', (r) => (r.playbooks[0].reviewedAt = '2026-02-31')],
  ['a missing review date', (r) => (r.playbooks[0].reviewedAt = '')],
  ['an unknown scenario', (r) => (r.playbooks[0].scenarioId = 'gas_leak' as never)],
  ['a repeated scenario', (r) => r.playbooks.push(r.playbooks[0])],
  ['a blank title', (r) => (r.playbooks[0].title = '  ')],
  ['no steps', (r) => (r.playbooks[0].steps = [])],
  ['a blank instruction', (r) => (r.playbooks[0].steps[0].instruction = ' ')],
  ['a gap in the step order', (r) => (r.playbooks[0].steps[1].order = 3)],
  ['steps out of order', (r) => r.playbooks[0].steps.reverse()],
  ['a step without a source', (r) => (r.playbooks[0].steps[0].sourceIds = [])],
  ['a step with an unknown source', (r) => (r.playbooks[0].steps[0].sourceIds = ['nope'])],
  ['no practice list', (r) => delete (r.playbooks[0] as Partial<EmergencyPlaybook>).practice],
  ['practice about an unknown step', (r) => (r.playbooks[0].practice[0].stepId = 'other')],
  ['practice with an answer that is not an option', (r) => (r.playbooks[0].practice[0].answer = 3)],
  ['practice with one option', (r) => r.playbooks[0].practice[0].options.pop()],
  ['practice without text', (r) => (r.playbooks[0].practice[0].question = ' ')],
  ['practice IDs that repeat', (r) => (r.playbooks[0].practice[1].id = 'q1')],
  ['an avoid item without a source', (r) => (r.playbooks[0].avoid[0].sourceIds = [])],
  ['a step source the playbook does not list', (r) => (r.playbooks[0].sourceIds = ['s1'])],
  ['a repeated source ID', (r) => r.sources.push(r.sources[0])],
  ['a blank organization', (r) => (r.sources[0].organization = '')],
  ['an http source', (r) => (r.sources[0].url = 'http://www.ready.gov/x')],
  ['a source off the allowlist', (r) => (r.sources[0].url = 'https://example.com/')],
  ['a lookalike hostname', (r) => (r.sources[0].url = 'https://ready.gov.example.com/')],
  ['an unlisted subdomain', (r) => (r.sources[0].url = 'https://blog.ready.gov/')],
  ['a hostname in the user part', (r) => (r.sources[0].url = 'https://ready.gov@example.com/')],
  ['a source that is not a URL', (r) => (r.sources[0].url = 'ready.gov')],
  ['no place list', (r) => delete (r as Partial<Mutable>).resources],
  ['a repeated place', (r) => r.resources.push(r.resources[0])],
  ['a place without a name', (r) => (r.resources[0].name = '')],
  ['a place without an address', (r) => (r.resources[0].address = ' ')],
  ['an unknown place category', (r) => (r.resources[0].category = 'bank' as never)],
  ['an unknown city', (r) => (r.resources[0].city = 'cary' as never)],
  ['swapped coordinates', (r) => Object.assign(r.resources[0], { latitude: -78.64, longitude: 35.78 })],
  ['a missing coordinate', (r) => (r.resources[0].latitude = undefined as never)],
  ['911 as a place phone number', (r) => (r.resources[0].phone = '911')],
  ['a place source off the allowlist', (r) => (r.resources[0].sourceUrl = 'https://example.com/')],
  ['a lookalike of a hospital site', (r) => (r.resources[0].sourceUrl = 'https://wakemed.org.example.com/')],
  // Approved for places only.
  ['a hospital site as a guide source', (r) => (r.sources[0].url = 'https://www.wakemed.org/')],
  ['a place without a verification date', (r) => (r.resources[0].verifiedAt = '')],
])('rejects a release with %s', (_, change) => {
  const release = testRelease();
  change(release);
  expect(() => validateRelease(release)).toThrow(/Invalid release/);
});

it.each([null, undefined, 'text', [], {}, { version: 1 }])('rejects %p', (value) => {
  expect(() => validateRelease(value)).toThrow(/Invalid release/);
});

describe('bundled release', () => {
  it('is valid', () => {
    expect(() => validateRelease(bundledRelease)).not.toThrow();
  });

  // Change this list only together with owner-approved content.
  it('contains only approved playbooks', () => {
    expect(bundledRelease.playbooks.map((p) => p.scenarioId)).toEqual(['kitchen_fire']);
  });

  // Change this list only together with places the owner approved.
  it('contains only approved places', () => {
    expect(bundledRelease.resources.map((r) => r.id)).toEqual([
      'wakemed-raleigh',
      'wakemed-north',
      'unc-rex',
      'duke-raleigh',
      'duke-university',
      'duke-regional',
      'wake-recovery-response',
      'durham-recovery-response',
    ]);
  });
});
