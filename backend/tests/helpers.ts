import Anthropic from '@anthropic-ai/sdk';
import { vi } from 'vitest';

import type { EmergencyInterpretation } from '../src/types/emergency.ts';

export const description = 'There is smoke coming from the kitchen. My mom feels dizzy.';

export const interpretation: EmergencyInterpretation = {
  candidateScenarios: ['kitchen_fire'],
  reportedFacts: ['smoke coming from the kitchen'],
  possibleWarningSignals: ['My mom feels dizzy'],
  missingInformation: ['location'],
  requiresClarification: false,
};

/** An API reply carrying `output` as its JSON text. */
export function reply(output: unknown, stopReason = 'end_turn'): Response {
  const text = typeof output === 'string' ? output : JSON.stringify(output);
  return Response.json({
    id: 'msg_test',
    type: 'message',
    role: 'assistant',
    model: 'test-model',
    content: [{ type: 'text', text }],
    stop_reason: stopReason,
    stop_sequence: null,
    usage: { input_tokens: 1, output_tokens: 1 },
  });
}

/** The real SDK with a fake network, so no credits are used. */
export function fakeClaude(respond: () => Response | Promise<Response>) {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => respond());
  const client = new Anthropic({ apiKey: 'test', maxRetries: 0, fetch });
  const sentBody = () => JSON.parse(String(fetch.mock.calls[0]?.[1]?.body));
  return { client, fetch, sentBody };
}
