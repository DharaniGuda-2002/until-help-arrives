export const scenarioIds = [
  'kitchen_fire',
  'extreme_heat',
  'power_outage',
  'carbon_monoxide',
  'severe_storm',
  'flooding',
] as const;

export type ScenarioId = (typeof scenarioIds)[number];

export type SituationId = ScenarioId | 'other_fire' | 'medical_emergency' | 'gas_leak';

export interface Situation {
  id: SituationId;
  title: string;
  description: string;
  /** Null when no scenario covers this situation. It then always gets the safe fallback. */
  scenarioId: ScenarioId | null;
  /** True only once a reviewed playbook for the scenario ships with the app. */
  hasApprovedPlaybook: boolean;
}

// Descriptions say what each choice covers. They must not contain safety instructions.
export const situations: readonly Situation[] = [
  {
    id: 'kitchen_fire',
    title: 'Kitchen fire',
    description: 'Fire or smoke while cooking.',
    scenarioId: 'kitchen_fire',
    hasApprovedPlaybook: false,
  },
  {
    id: 'other_fire',
    title: 'Other fire or smoke',
    description: 'Building smoke or wildfire.',
    scenarioId: null,
    hasApprovedPlaybook: false,
  },
  {
    id: 'extreme_heat',
    title: 'Extreme heat',
    description: 'Heat illness or cooling support.',
    scenarioId: 'extreme_heat',
    hasApprovedPlaybook: false,
  },
  {
    id: 'severe_storm',
    title: 'Severe weather',
    description: 'Storms, high wind or tornado alerts.',
    scenarioId: 'severe_storm',
    hasApprovedPlaybook: false,
  },
  {
    id: 'flooding',
    title: 'Flooding',
    description: 'Water rising at home or on roads.',
    scenarioId: 'flooding',
    hasApprovedPlaybook: false,
  },
  {
    id: 'power_outage',
    title: 'Power outage',
    description: 'No power, or damaged power lines.',
    scenarioId: 'power_outage',
    hasApprovedPlaybook: false,
  },
  {
    id: 'carbon_monoxide',
    title: 'Possible carbon monoxide',
    description: 'Generator, appliance or alarm concern.',
    scenarioId: 'carbon_monoxide',
    hasApprovedPlaybook: false,
  },
  {
    id: 'medical_emergency',
    title: 'Medical emergency',
    description: 'Severe symptoms or injury.',
    scenarioId: null,
    hasApprovedPlaybook: false,
  },
  {
    id: 'gas_leak',
    title: 'Gas leak',
    description: 'Smell or sound of leaking gas.',
    scenarioId: null,
    hasApprovedPlaybook: false,
  },
];

export function findSituation(id: string | undefined): Situation | undefined {
  return situations.find((situation) => situation.id === id);
}

/** Shown with the safe fallback. Hostnames must be on the trusted-source allowlist. */
export const officialSources = [
  { name: 'Ready.gov', hostname: 'ready.gov', url: 'https://www.ready.gov/' },
  { name: 'National Weather Service', hostname: 'weather.gov', url: 'https://www.weather.gov/' },
  { name: 'American Red Cross', hostname: 'redcross.org', url: 'https://www.redcross.org/' },
] as const;
