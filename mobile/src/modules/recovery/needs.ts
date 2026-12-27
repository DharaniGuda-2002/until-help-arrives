import type { LucideIcon } from 'lucide-react-native';
import DollarSign from 'lucide-react-native/icons/dollar-sign';
import Heart from 'lucide-react-native/icons/heart';
import House from 'lucide-react-native/icons/house';
import Utensils from 'lucide-react-native/icons/utensils';
import Zap from 'lucide-react-native/icons/zap';

export interface RecoveryNeed {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  sources: readonly { name: string; url: string }[];
}

const durhamCrisisServices =
  'https://www.dconc.gov/county-departments/departments-f-z/social-services/aging-and-adult-services/crisis-services';

// Owner-approved links, 2026-12-27. Every host must be on the source allowlist.
export const recoveryNeeds: readonly RecoveryNeed[] = [
  {
    id: 'accommodation',
    title: 'Temporary housing',
    description: 'Shelter, relocation and short-term stays.',
    icon: House,
    sources: [
      {
        name: 'Emergency shelter (Red Cross)',
        url: 'https://www.redcross.org/get-help/disaster-relief-and-recovery-services/find-an-open-shelter.html',
      },
      {
        name: 'Disaster housing assistance (FEMA)',
        url: 'https://www.fema.gov/assistance/individual/sheltering-housing-options',
      },
      {
        name: 'Pets in emergencies (Wake County)',
        url: 'https://www.wake.gov/departments-government/animal-services/pet-owners/emergency-preparedness-pets-their-families',
      },
    ],
  },
  {
    id: 'food',
    title: 'Food and essential supplies',
    description: 'Community support and distribution points.',
    icon: Utensils,
    sources: [
      {
        name: 'Find food (Wake County)',
        url: 'https://www.wake.gov/departments-government/wake-county-food-security-program/find-food-wake-county',
      },
      { name: 'Crisis services (Durham County)', url: durhamCrisisServices },
      {
        name: 'Community resources (Raleigh)',
        url: 'https://raleighnc.gov/community/services/community-resources',
      },
    ],
  },
  {
    id: 'home',
    title: 'Utilities and home damage',
    description: 'Restoration, cleanup and reporting.',
    icon: Zap,
    sources: [
      { name: 'Recovering from disaster (Ready.gov)', url: 'https://www.ready.gov/recovering-disaster' },
      {
        name: 'Returning home safely (CDC)',
        url: 'https://www.cdc.gov/natural-disasters/safety/returning-home-after-natural-disaster.html',
      },
      {
        name: 'Emergency management (Wake County)',
        url: 'https://www.wake.gov/departments-government/fire-services-emergency-management/emergency-management',
      },
    ],
  },
  {
    id: 'financial',
    title: 'Financial assistance',
    description: 'Government and community programs.',
    icon: DollarSign,
    sources: [
      {
        name: 'Housing and other needs (FEMA)',
        url: 'https://www.fema.gov/assistance/individual/housing',
      },
      { name: 'Crisis services (Durham County)', url: durhamCrisisServices },
    ],
  },
  {
    id: 'wellbeing',
    title: 'Health and wellbeing',
    description: 'Emotional support and care resources.',
    icon: Heart,
    sources: [
      {
        name: 'Coping with a disaster (CDC)',
        url: 'https://www.cdc.gov/natural-disasters/communication-resources/coping-with-a-disaster-or-traumatic-event-factsheet.html',
      },
      {
        name: 'Recovery services (Red Cross)',
        url: 'https://www.redcross.org/get-help/disaster-relief-and-recovery-services.html',
      },
    ],
  },
];
