// The list in docs/SAFETY_AND_PRIVACY.md. A test checks that the app uses the same one.
export const trustedHosts: readonly string[] = [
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

const maxRedirects = 5;
const timeoutMs = 10_000;
const trackingParameter = /^(utm_.*|gclid|fbclid|mc_cid|mc_eid)$/i;

export const domainOf = (url: string) => new URL(url).hostname.replace(/^www\./, '');

/** Exact hostnames only, apart from "www.". */
export function isTrustedUrl(url: string): boolean {
  if (!URL.canParse(url)) return false;
  const { protocol, port, username, password } = new URL(url);
  return (
    protocol === 'https:' && !port && !username && !password && trustedHosts.includes(domainOf(url))
  );
}

/** One form for addresses that lead to the same page. */
export function normalizeUrl(address: string): string {
  const url = new URL(address);
  if (url.protocol === 'http:') url.protocol = 'https:';
  url.hash = '';
  [...url.searchParams.keys()]
    .filter((name) => trackingParameter.test(name))
    .forEach((name) => url.searchParams.delete(name));
  if (url.pathname !== '/') url.pathname = url.pathname.replace(/\/+$/, '');
  return url.href;
}

export type CheckUrl = (url: string) => Promise<{ url: string } | { rejected: string }>;

/** Follows redirects one at a time, so an untrusted address is never requested. */
export function createUrlChecker(fetch: typeof globalThis.fetch): CheckUrl {
  return async (start) => {
    let url = start;
    for (let hops = 0; hops <= maxRedirects; hops++) {
      if (!isTrustedUrl(url)) return { rejected: 'redirects to an untrusted address' };
      let response: Response;
      try {
        response = await fetch(url, {
          redirect: 'manual',
          signal: AbortSignal.timeout(timeoutMs),
        });
        await response.body?.cancel();
      } catch {
        return { rejected: 'could not be reached' };
      }
      const location = response.headers.get('location');
      if (response.status < 300 || response.status >= 400 || !location) {
        const isMissing = response.status === 404 || response.status === 410;
        return isMissing ? { rejected: 'page not found' } : { url };
      }
      if (!URL.canParse(location, url)) return { rejected: 'redirects to an untrusted address' };
      url = new URL(location, url).href;
    }
    return { rejected: 'too many redirects' };
  };
}
