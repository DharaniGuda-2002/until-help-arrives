import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Text } from 'react-native';

import { Button } from '@/components/Button';
import { DetailCard } from '@/components/DetailCard';
import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { StatusChip } from '@/components/StatusChip';
import { OfficialSources } from '@/modules/emergency/OfficialSources';
import { formatDate } from '@/modules/knowledge/dates';
import {
  availabilityUnknown,
  categoryNames,
  cityNames,
  directionsUrl,
  useResources,
} from '@/modules/map/resources';
import { useTheme } from '@/theme/ThemeProvider';
import { typography } from '@/theme/tokens';

export default function ResourceDetails() {
  const { resourceId } = useLocalSearchParams<{ resourceId: string }>();
  const { colors } = useTheme();
  const [hasFailed, setHasFailed] = useState(false);
  const resources = useResources();
  const place = resources?.find(({ id }) => id === resourceId);
  if (!place) {
    return (
      <Screen
        kind="stack"
        title={resources ? 'Not found' : 'Opening saved place…'}
        subtitle={resources ? 'This place is not saved on this phone.' : 'Resource details'}
      />
    );
  }

  async function openDirections(url: string) {
    setHasFailed(false);
    try {
      await Linking.openURL(url);
    } catch {
      setHasFailed(true);
    }
  }

  return (
    <Screen kind="stack" title={categoryNames[place.category]} subtitle="Resource details">
      <StatusChip label="Availability not confirmed" tone="warning" />
      <DetailCard title={place.name} text={`${cityNames[place.city]}, NC`} />
      <DetailCard title="Address" text={place.address} selectable />
      <DetailCard title="Phone" text={place.phone ?? 'No verified number saved.'} selectable />
      <OfficialSources sources={[{ name: 'Official listing', url: place.sourceUrl }]} />
      <NoticeCard
        tone="information"
        title="Last verified"
        text={`${formatDate(place.verifiedAt)}. ${availabilityUnknown}`}
      />
      <Button label="Open directions" onPress={() => openDirections(directionsUrl(place))} />
      {hasFailed && (
        <Text accessibilityRole="alert" style={[typography.label, { color: colors.emergency }]}>
          Could not open a maps app. Use the address above.
        </Text>
      )}
    </Screen>
  );
}
