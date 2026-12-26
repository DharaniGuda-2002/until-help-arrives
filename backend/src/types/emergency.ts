import { z } from 'zod';

// Must match mobile/src/modules/emergency/situations.ts. A test checks this.
export const scenarioIds = [
  'kitchen_fire',
  'extreme_heat',
  'power_outage',
  'carbon_monoxide',
  'severe_storm',
  'flooding',
] as const;

/** What Claude may return. Free text is limited to quotes, which claude.service.ts checks. */
export const emergencyInterpretation = z.strictObject({
  candidateScenarios: z.array(z.enum(scenarioIds)),
  reportedFacts: z.array(z.string()),
  possibleWarningSignals: z.array(z.string()),
  missingInformation: z.array(
    z.enum(['location', 'people_affected', 'symptoms_or_hazards', 'actions_taken']),
  ),
  requiresClarification: z.boolean(),
});

export type EmergencyInterpretation = z.infer<typeof emergencyInterpretation>;
