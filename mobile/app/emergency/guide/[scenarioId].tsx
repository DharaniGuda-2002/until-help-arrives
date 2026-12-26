import { useLocalSearchParams } from 'expo-router';

import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { DangerNotice } from '@/modules/emergency/DangerNotice';
import { OfficialSources } from '@/modules/emergency/OfficialSources';
import { findSituation } from '@/modules/emergency/situations';

// Shows the safe fallback for every situation until approved playbooks can be stored and shown.
export default function Guide() {
  const { scenarioId } = useLocalSearchParams<{ scenarioId: string }>();
  const situation = findSituation(scenarioId);
  return (
    <Screen
      kind="emergency"
      title={situation?.title ?? 'Situation not recognized'}
      subtitle="Follow official emergency instructions."
    >
      <DangerNotice />
      <NoticeCard
        tone="information"
        title="No approved guide yet"
        text="This app has no reviewed steps for this situation. Use the official sources below."
      />
      <OfficialSources />
    </Screen>
  );
}
