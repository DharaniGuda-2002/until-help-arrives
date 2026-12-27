import { Writable } from 'node:stream';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { scenarioIds as mobileScenarioIds } from '../../mobile/src/modules/emergency/situations.ts';
import { buildApp } from '../src/app.ts';
import { readRelease, releasePath } from '../src/repositories/release.repository.ts';
import { InterpretationError, type Interpret } from '../src/services/claude.service.ts';
import { scenarioIds } from '../src/types/emergency.ts';
import { description, interpretation } from './helpers.ts';

const url = '/api/v1/emergency/interpret';
const valid = { description, inputMethod: 'text' };

let logs = '';
let app: Awaited<ReturnType<typeof buildApp>>;

async function start(interpret = vi.fn<Interpret>(async () => interpretation)) {
  logs = '';
  const stream = new Writable({
    write(chunk, _encoding, done) {
      logs += chunk;
      done();
    },
  });
  app = await buildApp({
    interpret,
    release: readRelease(releasePath),
    getAlerts: vi.fn(),
    logger: { level: 'info', stream },
  });
  return interpret;
}

const post = (payload: unknown, headers = {}) =>
  app.inject({ method: 'POST', url, payload: payload as object, headers });

afterEach(() => app?.close());

it('reports health without calling Claude', async () => {
  const interpret = await start();
  const response = await app.inject('/api/v1/health');
  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual({ status: 'ok' });
  expect(interpret).not.toHaveBeenCalled();
});

it('returns the interpretation', async () => {
  const interpret = await start();
  const response = await post({ ...valid, city: 'Raleigh', county: 'Wake' });
  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual(interpretation);
  // The city and county are not needed to understand the text, so Claude never gets them.
  expect(interpret).toHaveBeenCalledExactlyOnceWith(description);
});

describe('invalid requests', () => {
  it.each<[string, unknown]>([
    ['no body', undefined],
    ['no description', { inputMethod: 'text' }],
    ['a blank description', { ...valid, description: ' \n ' }],
    ['a description that is not text', { ...valid, description: 5 }],
    ['a description over 2,000 characters', { ...valid, description: 'secret '.repeat(300) }],
    ['an unknown input method', { ...valid, inputMethod: 'secret' }],
    ['an unknown field', { ...valid, secret: 'secret' }],
  ])('rejects %s without echoing it', async (_, payload) => {
    const interpret = await start();
    const response = await post(payload);
    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ error: 'invalid_request' });
    expect(interpret).not.toHaveBeenCalled();
  });

  it('rejects broken JSON without echoing it', async () => {
    await start();
    const response = await post('{"secret', { 'content-type': 'application/json' });
    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ error: 'invalid_request' });
  });

  it('rejects a very large body', async () => {
    await start();
    const response = await post({ ...valid, description: 'a'.repeat(20_000) });
    expect(response.statusCode).toBe(413);
    expect(response.json()).toEqual({ error: 'request_too_large' });
  });
});

it.each([new InterpretationError('RateLimitError 429'), new Error(`bug near ${description}`)])(
  'returns 503 when interpretation fails',
  async (error) => {
    await start(vi.fn().mockRejectedValue(error));
    const response = await post(valid);
    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({ error: 'interpretation_unavailable' });
    expect(logs).not.toContain('smoke');
  },
);

it('limits interpretation requests per client, but not health checks', async () => {
  const interpret = await start();
  for (let i = 0; i < 10; i++) expect((await post(valid)).statusCode).toBe(200);
  const response = await post(valid);
  expect(response.statusCode).toBe(429);
  expect(response.json()).toEqual({ error: 'too_many_requests' });
  expect(interpret).toHaveBeenCalledTimes(10);
  expect((await app.inject('/api/v1/health')).statusCode).toBe(200);
});

it('cannot be bypassed by faking the forwarded address', async () => {
  await start();
  const from = (faked: number) =>
    post(valid, { 'x-forwarded-for': `10.0.0.${faked}, 203.0.113.9` });
  for (let i = 0; i < 10; i++) expect((await from(i)).statusCode).toBe(200);
  expect((await from(99)).statusCode).toBe(429);
  expect((await post(valid, { 'x-forwarded-for': '203.0.113.10' })).statusCode).toBe(200);
});

it('returns a plain 404', async () => {
  await start();
  const response = await app.inject('/api/v1/secret');
  expect(response.statusCode).toBe(404);
  expect(response.json()).toEqual({ error: 'not_found' });
});

it('logs requests without the description, location, query or IP address', async () => {
  await start();
  await app.inject({
    method: 'POST',
    url: `${url}?note=secret`,
    payload: { ...valid, city: 'Raleigh' },
    headers: { 'x-forwarded-for': '203.0.113.9' },
  });
  expect(logs).toContain('"statusCode":200');
  expect(logs).not.toMatch(/smoke|Raleigh|secret|203\.0\.113|127\.0\.0/);
});

it('knows the same scenarios as the mobile app', () => {
  expect(scenarioIds).toEqual(mobileScenarioIds);
});
