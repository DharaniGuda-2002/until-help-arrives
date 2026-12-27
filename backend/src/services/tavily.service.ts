import { z } from 'zod';

import { collectableHosts } from '../validators/source.validator.ts';

/** The message is safe to log: it never contains the key or Tavily's reply. */
export class TavilyError extends Error {}

export interface Tavily {
  search: (query: string) => Promise<{
    pages: { title: string; url: string; publishedAt: string | null }[];
    credits: number;
  }>;
  extract: (urls: string[]) => Promise<{ pages: { url: string; text: string }[]; credits: number }>;
}

const timeoutMs = 60_000;
const usage = z.object({ credits: z.number() }).optional();
const searchReply = z.object({
  results: z.array(
    z.object({ title: z.string(), url: z.string(), published_date: z.string().nullish() }),
  ),
  usage,
});
const extractReply = z.object({
  results: z.array(z.object({ url: z.string(), raw_content: z.string() })),
  usage,
});

export function createTavily(apiKey: string, fetch: typeof globalThis.fetch): Tavily {
  async function post<T>(path: string, body: object, schema: z.ZodType<T>): Promise<T> {
    const response = await fetch(`https://api.tavily.com/${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ ...body, include_usage: true }),
      signal: AbortSignal.timeout(timeoutMs),
    }).catch(() => {
      throw new TavilyError('Tavily could not be reached');
    });
    if (!response.ok) throw new TavilyError(`Tavily answered ${response.status}`);
    const reply = schema.safeParse(await response.json().catch(() => null));
    if (!reply.success) throw new TavilyError('Tavily sent an unexpected reply');
    return reply.data;
  }

  return {
    async search(query) {
      const { results, usage } = await post(
        'search',
        {
          query,
          include_domains: collectableHosts,
          max_results: 8,
          search_depth: 'basic',
          include_answer: false,
        },
        searchReply,
      );
      return {
        pages: results.map(({ title, url, published_date }) => ({
          title,
          url,
          publishedAt: published_date ?? null,
        })),
        credits: usage?.credits ?? 0,
      };
    },
    async extract(urls) {
      const { results, usage } = await post(
        'extract',
        // The basic mode leaves out bullet lists on some official pages.
        { urls, extract_depth: 'advanced', format: 'markdown' },
        extractReply,
      );
      return {
        pages: results.map(({ url, raw_content }) => ({ url, text: raw_content })),
        credits: usage?.credits ?? 0,
      };
    },
  };
}
