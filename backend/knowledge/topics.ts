import type { Topic } from '../src/services/discovery.service.ts';

/** The first four guides, with the pages that knowledge/guides/ quotes. */
export const topics: readonly Topic[] = [
  {
    id: 'kitchen_fire',
    query: 'cooking fire safety: what to do if a kitchen or grease fire starts',
    pages: [
      {
        title: 'What To Do if a Fire Starts',
        url: 'https://www.redcross.org/get-help/how-to-prepare-for-emergencies/types-of-emergencies/fire/if-a-fire-starts.html',
      },
      {
        title: 'Choosing and Using Fire Extinguishers',
        url: 'https://www.usfa.fema.gov/prevention/home-fires/prepare-for-fire/fire-extinguishers',
      },
      {
        title: 'Cooking Fire Safety',
        url: 'https://www.usfa.fema.gov/prevention/home-fires/prevent-fires/cooking',
      },
      {
        title: 'Is Your Home a Fire Hazard?',
        url: 'https://www.redcross.org/get-help/how-to-prepare-for-emergencies/types-of-emergencies/fire/is-your-home-a-fire-hazard.html',
      },
      {
        title: 'Fire Safety Equipment',
        url: 'https://www.redcross.org/get-help/how-to-prepare-for-emergencies/types-of-emergencies/fire/fire-safety-equipment.html',
      },
      { title: 'Home Fires', url: 'https://www.ready.gov/home-fires' },
    ],
  },
  {
    id: 'extreme_heat',
    query: 'extreme heat safety: heat stroke and heat exhaustion, what to do',
    pages: [
      {
        title: 'Heat Cramps, Exhaustion, Stroke',
        url: 'https://www.weather.gov/safety/heat-illness',
      },
      { title: 'Extreme Heat', url: 'https://www.ready.gov/heat' },
    ],
  },
  {
    id: 'power_outage',
    query: 'power outage safety: what to do during a power outage',
    pages: [
      {
        title: 'Power Outage Safety',
        url: 'https://www.redcross.org/get-help/how-to-prepare-for-emergencies/types-of-emergencies/power-outage.html',
      },
      { title: 'Power Outages', url: 'https://www.ready.gov/power-outages' },
    ],
  },
  {
    id: 'carbon_monoxide',
    query: 'carbon monoxide alarm or poisoning: what to do',
    pages: [
      {
        title: 'Carbon Monoxide Poisoning Safety',
        url: 'https://www.redcross.org/get-help/how-to-prepare-for-emergencies/types-of-emergencies/carbon-monoxide-poisoning.html',
      },
    ],
  },
];
