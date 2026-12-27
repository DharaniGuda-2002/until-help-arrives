import { expect, it, vi } from 'vitest';

import { createTavily, TavilyError } from '../src/services/tavily.service.ts';
import { collectableHosts } from '../src/validators/source.validator.ts';

const key = 'tvly-secret';
function tavily(respond: () => Response | Promise<Response>) {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => respond());
  const sent = () => {
    const [url, init] = fetch.mock.calls[0]!;
    return { url, headers: new Headers(init?.headers), body: JSON.parse(String(init?.body)) };
  };
  return { client: createTavily(key, fetch), sent };
}

it('searches only the allowlist, without asking for an AI answer', async () => {
  const { client, sent } = tavily(() =>
    Response.json({
      results: [
        { title: 'Heat', url: 'https://ready.gov/heat', content: 'x', score: 1, published_date: null },
      ],
      usage: { credits: 1 },
    }),
  );
  await expect(client.search('heat')).resolves.toEqual({
    pages: [{ title: 'Heat', url: 'https://ready.gov/heat', publishedAt: null }],
    credits: 1,
  });
  expect(sent().url).toBe('https://api.tavily.com/search');
  expect(sent().headers.get('authorization')).toBe(`Bearer ${key}`);
  expect(sent().body).toMatchObject({ query: 'heat', include_domains: collectableHosts, include_answer: false });
  expect(collectableHosts).toContain('ready.gov');
  expect(collectableHosts).not.toContain('redcross.org');
  expect(JSON.stringify(sent().body)).not.toContain(key);
});

it('extracts page text', async () => {
  const { client, sent } = tavily(() =>
    Response.json({
      results: [{ url: 'https://ready.gov/heat', raw_content: 'Text', title: null }],
      failed_results: [{ url: 'https://cdc.gov/x', error: 'timeout' }],
    }),
  );
  await expect(client.extract(['https://ready.gov/heat', 'https://cdc.gov/x'])).resolves.toEqual({
    pages: [{ url: 'https://ready.gov/heat', text: 'Text' }],
    credits: 0,
  });
  expect(sent().url).toBe('https://api.tavily.com/extract');
  expect(sent().body.urls).toHaveLength(2);
  // The basic mode dropped safety steps in lists from official pages.
  expect(sent().body.extract_depth).toBe('advanced');
});

it.each([
  ['a refused key', () => Response.json({ detail: `bad ${key}` }, { status: 401 }), 'Tavily answered 401'],
  ['an unexpected reply', () => Response.json({ results: 'none' }), 'Tavily sent an unexpected reply'],
  ['a reply that is not JSON', () => new Response('<html>'), 'Tavily sent an unexpected reply'],
  ['no connection', () => Promise.reject(new Error(`failed ${key}`)), 'Tavily could not be reached'],
])('reports %s without the key', async (_name, respond, message) => {
  const error = await tavily(respond).client.search('heat').catch((e: unknown) => e);
  expect(error).toBeInstanceOf(TavilyError);
  expect((error as Error).message).toBe(message);
});
