// The list in docs/SAFETY_AND_PRIVACY.md. A test checks that the app uses the same one.
export const organizations: Readonly<Record<string, string>> = {
  'ready.gov': 'Ready.gov',
  'usfa.fema.gov': 'U.S. Fire Administration',
  'fema.gov': 'FEMA',
  'cdc.gov': 'CDC',
  'weather.gov': 'National Weather Service',
  'redcross.org': 'American Red Cross',
  'heart.org': 'American Heart Association',
  'ncdps.gov': 'NC Department of Public Safety',
  'raleighnc.gov': 'City of Raleigh',
  'wake.gov': 'Wake County',
  'durhamnc.gov': 'City of Durham',
  'dconc.gov': 'Durham County',
};

export const trustedHosts: readonly string[] = Object.keys(organizations);

/** The app may link to these sites, but their terms do not allow collecting or reusing pages. */
const linkOnlyHosts = ['redcross.org'];
export const collectableHosts = trustedHosts.filter((host) => !linkOnlyHosts.includes(host));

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

export const isCollectableUrl = (url: string) =>
  isTrustedUrl(url) && collectableHosts.includes(domainOf(url));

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

/** The same for "www." and other forms of one page's address. */
export const pageKey = (url: string) => normalizeUrl(url).replace('https://www.', 'https://');

export type CheckUrl = (url: string) => Promise<{ url: string } | { rejected: string }>;

/** Follows redirects one at a time, so an address that may not be collected is never requested. */
export function createUrlChecker(fetch: typeof globalThis.fetch): CheckUrl {
  return async (start) => {
    let url = start;
    for (let hops = 0; hops <= maxRedirects; hops++) {
      if (!isCollectableUrl(url)) return { rejected: 'redirects to an untrusted address' };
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
