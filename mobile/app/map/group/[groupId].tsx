import { useLocalSearchParams, useRouter } from 'expo-router';

import { LinkRow } from '@/components/LinkRow';
import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { OfficialSources } from '@/modules/emergency/OfficialSources';
import { officialSources } from '@/modules/emergency/situations';
import { cities } from '@/modules/knowledge/release';
import {
  availabilityUnknown,
  categoryNames,
  cityNames,
  resourceGroups,
  useResources,
} from '@/modules/map/resources';

export default function ResourceList() {
  const router = useRouter();
  const params = useLocalSearchParams<{ groupId: string; city?: string }>();
  const resources = useResources();
  const group = resourceGroups.find(({ id }) => id === params.groupId);
  const city = cities.find((name) => name === params.city);
  const area = city ? cityNames[city] : 'Raleigh–Durham';
  if (!group) return <Screen kind="stack" title="Not found" subtitle="Go back to Nearby help." />;

  const places = resources
    ?.filter(({ category }) => group.categories.includes(category))
    .filter((place) => !city || place.city === city)
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <Screen kind="stack" title={group.title} subtitle={`Saved places in ${area}.`}>
      {places?.length === 0 && (
        <>
          <NoticeCard
            tone="information"
            title="No verified places yet"
            text={`This app has no verified places of this kind in ${area}. Check official sources.`}
          />
          <OfficialSources sources={officialSources} />
        </>
      )}
      {places && places.length > 0 && (
        <>
          <NoticeCard tone="warning" title="Check before you go" text={availabilityUnknown} />
          {places.map((place) => (
            <LinkRow
              key={place.id}
              title={place.name}
              description={`${categoryNames[place.category]} · ${place.address}`}
              icon={group.icon}
              onPress={() =>
                router.push({ pathname: '/map/[resourceId]', params: { resourceId: place.id } })
              }
            />
          ))}
        </>
      )}
    </Screen>
  );
}
