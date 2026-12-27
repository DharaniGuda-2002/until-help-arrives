import { useRouter } from 'expo-router';
import { useState } from 'react';

import { LinkRow } from '@/components/LinkRow';
import { Screen } from '@/components/Screen';
import type { City } from '@/modules/knowledge/release';
import { CityPicker } from '@/modules/map/CityPicker';
import { resourceGroups } from '@/modules/map/resources';

export default function NearbyHelp() {
  const router = useRouter();
  const [city, setCity] = useState<City>();
  return (
    <Screen kind="tab" title="Nearby help" subtitle="Local resources around your selected area.">
      <CityPicker city={city} onChange={setCity} />
      {resourceGroups.map(({ id, title, description, icon }) => (
        <LinkRow
          key={id}
          title={title}
          description={description}
          icon={icon}
          onPress={() =>
            router.push({ pathname: '/map/group/[groupId]', params: { groupId: id, city } })
          }
        />
      ))}
    </Screen>
  );
}
