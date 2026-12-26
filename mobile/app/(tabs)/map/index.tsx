import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';

// Placeholder until the Map workflow.
export default function NearbyHelp() {
  return (
    <Screen kind="tab" title="Nearby help" subtitle="Local resources around your selected area.">
      <NoticeCard tone="information" title="Not available yet" text="Nearby resources are not in this version." />
    </Screen>
  );
}
