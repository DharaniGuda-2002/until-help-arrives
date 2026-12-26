import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { DangerNotice } from '@/modules/emergency/DangerNotice';
import { SituationRow } from '@/modules/emergency/SituationRow';

export default function StormOutage() {
  return (
    <Screen
      kind="emergency"
      title="Storm or power outage"
      subtitle="Choose the condition you’re facing."
    >
      <DangerNotice />
      <SituationRow id="severe_storm" />
      <SituationRow id="flooding" />
      <SituationRow id="power_outage" />
      <NoticeCard
        tone="information"
        title="Local details may change"
        text="This app does not show live outage or road information. Confirm with local utilities and officials."
      />
    </Screen>
  );
}
