import type { Topic } from '../src/services/discovery.service.ts';

/** The first four guides. */
export const topics: readonly Topic[] = [
  { id: 'kitchen_fire', query: 'cooking fire safety: what to do if a kitchen or grease fire starts' },
  { id: 'extreme_heat', query: 'extreme heat safety: heat stroke and heat exhaustion, what to do' },
  { id: 'power_outage', query: 'power outage safety: what to do during a power outage' },
  { id: 'carbon_monoxide', query: 'carbon monoxide alarm or poisoning: what to do' },
];
