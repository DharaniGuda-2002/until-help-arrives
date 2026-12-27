import { z } from 'zod';

/** The message is safe to log. */
export class AlertsError extends Error {}

export const cities = ['raleigh', 'durham'] as const;
export type City = (typeof cities)[number];

const severities = ['Extreme', 'Severe', 'Moderate', 'Minor', 'Unknown'] as const;

export interface WeatherAlert {
  id: string;
  event: string;
  severity: (typeof severities)[number];
  area: string;
  sender: string;
  sentAt: string;
  startsAt: string;
  endsAt: string;
  /** Official text, word for word. */
  description: string | null;
  instruction: string | null;
}

export type GetAlerts = (city: City) => Promise<WeatherAlert[]>;

// Wake and Durham counties. A county code also returns alerts for its forecast zone.
const zones: Record<City, string> = { raleigh: 'NCC183', durham: 'NCC063' };

const timeoutMs = 8_000;
const keepMs = 60_000;

const time = z.iso.datetime({ offset: true }).transform((value) => new Date(value).toISOString());
const text = z.string().nullish().transform((value) => value ?? null);
// One bad alert rejects the whole reply. Dropping it could hide a warning.
const reply = z.object({
  features: z.array(
    z.object({
      properties: z.object({
        id: z.string().min(1),
        event: z.string().min(1),
        severity: z.enum(severities).catch('Unknown'),
        status: z.string(),
        messageType: z.string(),
        areaDesc: z.string(),
        senderName: z.string(),
        sent: time,
        effective: time,
        onset: time.nullish(),
        expires: time,
        ends: time.nullish(),
        description: text,
        instruction: text,
      }),
    }),
  ),
});

export function createAlerts(fetch: typeof globalThis.fetch, userAgent: string): GetAlerts {
  const saved = new Map<City, { at: number; alerts: Promise<WeatherAlert[]> }>();

  async function load(city: City): Promise<WeatherAlert[]> {
    const response = await fetch(`https://api.weather.gov/alerts/active/zone/${zones[city]}`, {
      headers: { accept: 'application/geo+json', 'user-agent': userAgent },
      signal: AbortSignal.timeout(timeoutMs),
    }).catch(() => {
      throw new AlertsError('The weather service could not be reached');
    });
    if (!response.ok) throw new AlertsError(`The weather service answered ${response.status}`);
    const result = reply.safeParse(await response.json().catch(() => null));
    if (!result.success) throw new AlertsError('The weather service sent an unexpected reply');
    return result.data.features
      .map(({ properties }) => properties)
      .filter(({ status, messageType }) => status === 'Actual' && messageType !== 'Cancel')
      .map((alert) => ({
        id: alert.id,
        event: alert.event,
        severity: alert.severity,
        area: alert.areaDesc,
        sender: alert.senderName,
        sentAt: alert.sent,
        startsAt: alert.onset ?? alert.effective,
        endsAt: alert.ends ?? alert.expires,
        description: alert.description,
        instruction: alert.instruction,
      }))
      .sort((a, b) => severities.indexOf(a.severity) - severities.indexOf(b.severity));
  }

  return (city) => {
    const recent = saved.get(city);
    if (recent && Date.now() - recent.at < keepMs) return recent.alerts;
    const alerts = load(city);
    const entry = { at: Date.now(), alerts };
    saved.set(city, entry);
    // A failed check is not kept, so the next request tries again.
    alerts.catch(() => {
      if (saved.get(city) === entry) saved.delete(city);
    });
    return alerts;
  };
}
