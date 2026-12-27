import { useLocalSearchParams } from 'expo-router';

import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { StatusChip } from '@/components/StatusChip';
import { OfficialSources } from '@/modules/emergency/OfficialSources';
import { recoveryNeeds } from '@/modules/recovery/needs';

export default function RecoveryNeed() {
  const params = useLocalSearchParams<{ need: string }>();
  const need = recoveryNeeds.find(({ id }) => id === params.need);
  if (!need) return <Screen kind="stack" title="Not found" subtitle="Go back to Recovery." />;
  return (
    <Screen kind="stack" title={need.title} subtitle={need.description}>
      <StatusChip label="Confirm availability directly" tone="warning" />
      <OfficialSources sources={need.sources} />
      <NoticeCard
        tone="information"
        title="Before you travel"
        text="Call ahead to confirm current availability, access requirements and accepted documents."
      />
    </Screen>
  );
}
