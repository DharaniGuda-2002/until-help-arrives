// Initial allowlist from docs/SAFETY_AND_PRIVACY.md. Hostnames match exactly, apart from "www.".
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

export function hostnameOf(url: string): string {
  return new URL(url).hostname.toLowerCase().replace(/^www\./, '');
}

export function isTrustedUrl(url: string): boolean {
  try {
    return new URL(url).protocol === 'https:' && trustedHosts.includes(hostnameOf(url));
  } catch {
    return false;
  }
}
