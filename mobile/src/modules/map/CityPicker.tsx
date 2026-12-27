import { ChoiceRow } from '@/components/ChoiceRow';
import type { City } from '@/modules/knowledge/release';

import { cityNames } from './resources';

interface CityPickerProps {
  /** Undefined means both cities. */
  city: City | undefined;
  onChange: (city: City | undefined) => void;
}

const options = [
  { value: undefined, label: 'Raleigh–Durham' },
  { value: 'raleigh', label: cityNames.raleigh },
  { value: 'durham', label: cityNames.durham },
] as const;

export function CityPicker({ city, onChange }: CityPickerProps) {
  return <ChoiceRow label="Area" options={options} value={city} onChange={onChange} />;
}
