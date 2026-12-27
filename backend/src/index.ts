import Anthropic from '@anthropic-ai/sdk';

import { buildApp } from './app.ts';
import { readRelease, releasePath } from './repositories/release.repository.ts';
import { createAlerts } from './services/alerts.service.ts';
import { createInterpreter } from './services/claude.service.ts';

const model = process.env.CLAUDE_MODEL;
if (!model) throw new Error('Set CLAUDE_MODEL to a Claude model ID.');

// The SDK reads its credentials from the environment. One retry keeps the wait short.
const interpret = createInterpreter(new Anthropic({ maxRetries: 1 }), model);
const app = await buildApp({
  interpret,
  release: readRelease(releasePath),
  getAlerts: createAlerts(fetch, process.env.NWS_USER_AGENT || 'weather-alerts-client'),
  logger: { level: 'info' },
});
await app.listen({ host: '0.0.0.0', port: Number(process.env.PORT ?? 8080) });
// Cloud Run sends this before it stops a copy. Requests that are already running can finish.
process.once('SIGTERM', () => void app.close());
