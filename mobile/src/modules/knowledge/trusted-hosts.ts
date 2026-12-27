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

/** Approved by the owner as sources for places on the map, never for guides. */
const placeHosts: readonly string[] = ['wakemed.org', 'unchealth.org', 'dukehealth.org'];

export function hostnameOf(url: string): string {
  return new URL(url).hostname.toLowerCase().replace(/^www\./, '');
}

function isOn(hosts: readonly string[], url: string): boolean {
  try {
    return new URL(url).protocol === 'https:' && hosts.includes(hostnameOf(url));
  } catch {
    return false;
  }
}

export const isTrustedUrl = (url: string) => isOn(trustedHosts, url);

export const isPlaceSource = (url: string) => isTrustedUrl(url) || isOn(placeHosts, url);
