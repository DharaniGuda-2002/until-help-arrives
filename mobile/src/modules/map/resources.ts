import type { LucideIcon } from 'lucide-react-native';
import Building2 from 'lucide-react-native/icons/building-2';
import Heart from 'lucide-react-native/icons/heart';
import Hospital from 'lucide-react-native/icons/hospital';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import * as database from '@/database/database';
import * as bundled from '@/modules/knowledge/bundled-release';
import { getResources } from '@/modules/knowledge/playbook.repository';
import {
  validateRelease,
  type City,
  type EmergencyResource,
  type ResourceCategory,
} from '@/modules/knowledge/release';

export const cityNames: Record<City, string> = { raleigh: 'Raleigh', durham: 'Durham' };

export const categoryNames: Record<ResourceCategory, string> = {
  hospital: 'Hospital',
  urgent_care: 'Urgent care',
  shelter: 'Shelter',
  cooling_center: 'Cooling center',
  food_water: 'Food and water',
  community: 'Community support',
};

export interface ResourceGroup {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  categories: readonly ResourceCategory[];
}

export const resourceGroups: readonly ResourceGroup[] = [
  {
    id: 'medical',
    title: 'Hospitals and urgent care',
    description: 'Address and phone details.',
    icon: Hospital,
    categories: ['hospital', 'urgent_care'],
  },
  {
    id: 'shelter',
    title: 'Shelters and cooling centers',
    description: 'Confirm availability before travel.',
    icon: Building2,
    categories: ['shelter', 'cooling_center'],
  },
  {
    id: 'support',
    title: 'Food, water and community support',
    description: 'Local listings and official links.',
    icon: Heart,
    categories: ['food_water', 'community'],
  },
];

/** Saved places are never known to be open. */
export const availabilityUnknown =
  'Availability unknown. Contact the facility or check the official source before you travel.';

/** Opens the phone's own maps app. It needs no key, and the address is all that is shared. */
export function directionsUrl({ address, latitude, longitude }: EmergencyResource): string {
  const query = encodeURIComponent(address);
  return Platform.OS === 'ios'
    ? `https://maps.apple.com/?daddr=${query}`
    : `geo:${latitude},${longitude}?q=${query}`;
}

async function loadResources(): Promise<EmergencyResource[]> {
  try {
    return await getResources(await database.getDatabase());
  } catch {
    return validateRelease(bundled.bundledRelease).resources;
  }
}

/** Undefined while loading. */
export function useResources(): EmergencyResource[] | undefined {
  const [resources, setResources] = useState<EmergencyResource[]>();

  useEffect(() => {
    let current = true;
    loadResources()
      .catch(() => [])
      .then((value) => {
        if (current) setResources(value);
      });
    return () => {
      current = false;
    };
  }, []);

  return resources;
}
