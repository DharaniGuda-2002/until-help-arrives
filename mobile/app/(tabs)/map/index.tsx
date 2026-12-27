import { useRouter } from 'expo-router';
import { useState } from 'react';

import { LinkRow } from '@/components/LinkRow';
import { Screen } from '@/components/Screen';
import type { City } from '@/modules/knowledge/release';
import { CityPicker } from '@/modules/map/CityPicker';
import { usePosition } from '@/modules/map/location.service';
import { LocationButton } from '@/modules/map/LocationButton';
import { ResourceMap } from '@/modules/map/ResourceMap';
import { resourceGroups, useResources } from '@/modules/map/resources';

export default function NearbyHelp() {
  const router = useRouter();
  const [city, setCity] = useState<City>();
  const resources = useResources();
  const position = usePosition();
  return (
    <Screen kind="tab" title="Nearby help" subtitle="Local resources around your selected area.">
      <CityPicker city={city} onChange={setCity} />
      <ResourceMap
        city={city}
        places={resources?.filter((place) => !city || place.city === city) ?? []}
        position={position}
        onSelect={({ id }) =>
          router.push({ pathname: '/map/[resourceId]', params: { resourceId: id } })
        }
      />
      <LocationButton />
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
