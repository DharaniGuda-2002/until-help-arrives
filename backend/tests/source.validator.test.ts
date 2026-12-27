import { describe, expect, it, vi } from 'vitest';

import { trustedHosts as mobileHosts } from '../../mobile/src/modules/knowledge/trusted-hosts.ts';
import {
  createUrlChecker,
  isTrustedUrl,
  normalizeUrl,
  trustedHosts,
} from '../src/validators/source.validator.ts';

it('uses the same allowlist as the app', () => {
  expect(trustedHosts).toEqual(mobileHosts);
});

it.each([
  ['https://ready.gov/heat', true],
  ['https://www.ready.gov/heat', true],
  ['https://WWW.READY.GOV/heat', true],
  ['http://ready.gov/heat', false],
  ['https://community.ready.gov/heat', false],
  ['https://ready.gov.example.com/heat', false],
  ['https://notready.gov/heat', false],
  ['https://example.com/?u=https://ready.gov', false],
  ['https://ready.gov@example.com/', false],
  ['https://user:pass@ready.gov/', false],
  ['https://ready.gov:8443/', false],
  ['not a url', false],
])('%s trusted: %s', (url, expected) => {
  expect(isTrustedUrl(url)).toBe(expected);
});

it.each([
  ['http://www.ready.gov/heat/', 'https://www.ready.gov/heat'],
  ['https://ready.gov/heat?utm_source=x&page=2&fbclid=y#steps', 'https://ready.gov/heat?page=2'],
  ['https://ready.gov/', 'https://ready.gov/'],
])('normalizes %s', (url, expected) => {
  expect(normalizeUrl(url)).toBe(expected);
});

describe('redirects', () => {
  const hop = (location: string, status = 301) =>
    new Response(null, { status, headers: { location } });
  const check = (...responses: Response[]) => {
    const fetch = vi.fn<typeof globalThis.fetch>();
    responses.forEach((response) => fetch.mockResolvedValueOnce(response));
    return { fetch, result: createUrlChecker(fetch)('https://ready.gov/heat') };
  };

  it('returns the final address and never follows a redirect blindly', async () => {
    const { fetch, result } = check(hop('https://www.ready.gov/heat'), hop('/extreme-heat'), new Response('ok'));
    await expect(result).resolves.toEqual({ url: 'https://www.ready.gov/extreme-heat' });
    fetch.mock.calls.forEach(([, init]) => expect(init?.redirect).toBe('manual'));
  });

  it.each(['https://example.com/', 'http://ready.gov/heat', 'https://ready.gov.example.com/'])(
    'rejects a hop to %s without requesting it',
    async (location) => {
      const { fetch, result } = check(hop(location));
      await expect(result).resolves.toEqual({ rejected: 'redirects to an untrusted address' });
      expect(fetch).toHaveBeenCalledTimes(1);
    },
  );

  it('rejects an untrusted hop even if it would lead back', async () => {
    const { result } = check(hop('https://example.com/'), hop('https://ready.gov/heat'));
    await expect(result).resolves.toHaveProperty('rejected');
  });

  it('gives up on a redirect loop', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(async () => hop('https://ready.gov/heat'));
    const result = await createUrlChecker(fetch)('https://ready.gov/heat');
    expect(result).toEqual({ rejected: 'too many redirects' });
    expect(fetch.mock.calls.length).toBeLessThanOrEqual(6);
  });

  it('rejects a missing page and an unreachable site', async () => {
    await expect(check(new Response('', { status: 404 })).result).resolves.toEqual({
      rejected: 'page not found',
    });
    const fetch = vi.fn<typeof globalThis.fetch>().mockRejectedValue(new Error('offline'));
    await expect(createUrlChecker(fetch)('https://ready.gov/heat')).resolves.toEqual({
      rejected: 'could not be reached',
    });
  });

  it('accepts a page whose site refuses automated visits', async () => {
    await expect(check(new Response('', { status: 403 })).result).resolves.toEqual({
      url: 'https://ready.gov/heat',
    });
  });
});

it('never requests a site whose terms do not allow it, even after a redirect', async () => {
  const location = 'https://www.redcross.org/heat';
  const fetch = vi.fn<typeof globalThis.fetch>(
    async () => new Response(null, { status: 302, headers: { location } }),
  );
  await expect(createUrlChecker(fetch)('https://www.ready.gov/heat')).resolves.toHaveProperty('rejected');
  expect(fetch).toHaveBeenCalledTimes(1);
});
