import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { buildApp } from '../src/app.ts';
import { readRelease, releasePath } from '../src/repositories/release.repository.ts';
import { createAlerts } from '../src/services/alerts.service.ts';

const tornado = {
  id: 'urn:oid:tornado',
  areaDesc: 'Wake, NC',
  sent: '2026-12-27T10:00:00-05:00',
  effective: '2026-12-27T10:00:00-05:00',
  onset: '2026-12-27T10:05:00-05:00',
  expires: '2026-12-27T10:45:00-05:00',
  ends: '2026-12-27T11:00:00-05:00',
  status: 'Actual',
  messageType: 'Alert',
  severity: 'Extreme',
  event: 'Tornado Warning',
  senderName: 'NWS Raleigh NC',
  headline: 'Tornado Warning issued',
  description: 'TEST DESCRIPTION',
  instruction: 'TEST INSTRUCTION',
};
const weather = (...alerts: object[]) =>
  Response.json({ features: alerts.map((properties) => ({ properties })) });

let app: Awaited<ReturnType<typeof buildApp>>;

async function start(respond: () => Response | Promise<Response>) {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => respond());
  app = await buildApp({
    interpret: vi.fn(),
    release: readRelease(releasePath),
    getAlerts: createAlerts(fetch, 'test-agent'),
  });
  return fetch;
}
const get = (city = 'raleigh') => app.inject(`/api/v1/alerts?city=${city}`);

beforeEach(() => vi.useFakeTimers({ toFake: ['Date'] }));
afterEach(async () => {
  vi.useRealTimers();
  await app.close();
});

it('passes on an alert word for word, with times in UTC', async () => {
  await start(() => weather(tornado));
  const response = await get();
  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual({
    alerts: [
      {
        id: 'urn:oid:tornado',
        event: 'Tornado Warning',
        severity: 'Extreme',
        area: 'Wake, NC',
        sender: 'NWS Raleigh NC',
        sentAt: '2026-12-27T15:00:00.000Z',
        startsAt: '2026-12-27T15:05:00.000Z',
        endsAt: '2026-12-27T16:00:00.000Z',
        description: 'TEST DESCRIPTION',
        instruction: 'TEST INSTRUCTION',
      },
    ],
  });
});

it.each([
  ['raleigh', 'NCC183'],
  ['durham', 'NCC063'],
])('asks for the county of %s', async (city, zone) => {
  const fetch = await start(() => weather());
  expect((await get(city)).json()).toEqual({ alerts: [] });
  const [url, init] = fetch.mock.calls[0]!;
  expect(url).toBe(`https://api.weather.gov/alerts/active/zone/${zone}`);
  expect(new Headers(init?.headers).get('user-agent')).toBe('test-agent');
});

it('uses the message times when the event has none, and copes with missing text', async () => {
  await start(() =>
    weather({ ...tornado, onset: null, ends: null, instruction: null, description: null, severity: 'New' }),
  );
  expect((await get()).json().alerts[0]).toMatchObject({
    startsAt: '2026-12-27T15:00:00.000Z',
    endsAt: '2026-12-27T15:45:00.000Z',
    instruction: null,
    description: null,
    severity: 'Unknown',
  });
});

it('leaves out tests and cancelled alerts', async () => {
  await start(() =>
    weather({ ...tornado, status: 'Test' }, { ...tornado, messageType: 'Cancel' }, tornado),
  );
  expect((await get()).json().alerts).toHaveLength(1);
});

it('lists the most severe alert first', async () => {
  await start(() =>
    weather({ ...tornado, id: 'a', severity: 'Minor' }, { ...tornado, id: 'b' }, { ...tornado, id: 'c', severity: 'Severe' }),
  );
  expect((await get()).json().alerts.map(({ id }: { id: string }) => id)).toEqual(['b', 'c', 'a']);
});

it('asks once a minute for each city', async () => {
  const fetch = await start(() => weather());
  await Promise.all([get(), get()]);
  await get();
  expect(fetch).toHaveBeenCalledTimes(1);
  await get('durham');
  expect(fetch).toHaveBeenCalledTimes(2);
  vi.setSystemTime(Date.now() + 61_000);
  await get();
  expect(fetch).toHaveBeenCalledTimes(3);
});

it.each([
  ['cannot be reached', () => Promise.reject(new Error('offline'))],
  ['answers with an error', () => new Response('no', { status: 503 })],
  ['does not send JSON', () => new Response('<html>')],
  ['leaves out the alert name', () => weather({ ...tornado, event: undefined })],
])('never reports "no alerts" when the service %s', async (_name, respond) => {
  const fetch = await start(respond);
  const response = await get();
  expect(response.statusCode).toBe(503);
  expect(response.json()).toEqual({ error: 'alerts_unavailable' });
  await get();
  expect(fetch).toHaveBeenCalledTimes(2);
});

it.each(['', 'cary', 'raleigh&city=durham'])('rejects the city "%s"', async (city) => {
  const fetch = await start(() => weather());
  expect((await get(city)).statusCode).toBe(400);
  expect(fetch).not.toHaveBeenCalled();
});
