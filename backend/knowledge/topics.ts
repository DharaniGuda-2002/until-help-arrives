import type { Topic } from '../src/services/discovery.service.ts';

/** The first four guides, with the pages that knowledge/guides/ quotes. */
export const topics: readonly Topic[] = [
  {
    id: 'kitchen_fire',
    query: 'cooking fire safety: what to do if a kitchen or grease fire starts',
    pages: [
      {
        title: 'Cook Safely: Watch What You Heat',
        url: 'https://www.usfa.fema.gov/downloads/fief/handouts/fief_cooking_safety_flyer_custom.pdf',
      },
      {
        title: 'Holiday Safety at Home',
        url: 'https://www.usfa.fema.gov/downloads/pdf/publications/holiday-fire-safety-at-home-handout.pdf',
      },
      {
        title: 'Cooking Fire Safety',
        url: 'https://www.usfa.fema.gov/downloads/pdf/publications/cooking_fire_safety_flyer.pdf',
      },
      {
        title: 'Choosing and Using Fire Extinguishers',
        url: 'https://www.usfa.fema.gov/prevention/home-fires/prepare-for-fire/fire-extinguishers',
      },
      {
        title: 'Home Fires',
        url: 'https://www.ready.gov/home-fires',
      },
    ],
  },
  {
    id: 'extreme_heat',
    query: 'extreme heat safety: heat stroke and heat exhaustion, what to do',
    pages: [
      {
        title: 'Heat-Related Illnesses',
        url: 'https://www.cdc.gov/natural-disasters/media/pdfs/2026/09/Heat_Related_Illness-NEWLOGO.pdf',
      },
      {
        title: 'Extreme Heat',
        url: 'https://www.ready.gov/heat',
      },
      {
        title: 'North American Monsoon Heat Stress',
        url: 'https://www.weather.gov/abq/northamericanmonsoon-heatstress',
      },
    ],
  },
  {
    id: 'power_outage',
    query: 'power outage safety: what to do during a power outage',
    pages: [
      {
        title: 'Sample Press Releases',
        url: 'https://www.usfa.fema.gov/prevention/fire-officials/public-information-officers/sample-press-releases',
      },
      {
        title: 'Power Outages',
        url: 'https://www.ready.gov/power-outages',
      },
      {
        title: 'Candle Fire Safety',
        url: 'https://www.usfa.fema.gov/prevention/home-fires/prevent-fires/candle',
      },
      {
        title: 'After a Hurricane',
        url: 'https://www.weather.gov/safety/hurricane-after',
      },
      {
        title: 'Avoid Deadly Carbon Monoxide',
        url: 'https://www.ncdps.gov/news/press-releases/2024/08/09/avoid-deadly-carbon-monoxide-during-and-after-tropical-system-debby',
      },
    ],
  },
  {
    id: 'carbon_monoxide',
    query: 'carbon monoxide alarm or poisoning: what to do',
    pages: [
      {
        title: 'After a Hurricane or Other Tropical Storm',
        url: 'https://www.cdc.gov/hurricanes/safety/how-to-safely-stay-safe-after-a-hurricane-or-other-tropical-storm.html',
      },
      {
        title: 'Avoid Deadly Carbon Monoxide',
        url: 'https://www.ncdps.gov/news/press-releases/2024/08/09/avoid-deadly-carbon-monoxide-during-and-after-tropical-system-debby',
      },
      {
        title: 'Burn Prevention, First Aid and Calling 911',
        url: 'https://www.usfa.fema.gov/prevention/life-safety-hazards/burns-first-aid-911',
      },
      {
        title: 'Power Outages',
        url: 'https://www.ready.gov/power-outages',
      },
      {
        title: 'After a Hurricane',
        url: 'https://www.weather.gov/safety/hurricane-after',
      },
    ],
  },
];
