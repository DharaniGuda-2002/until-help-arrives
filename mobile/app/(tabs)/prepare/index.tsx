import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';

// Placeholder until the Prepare workflow.
export default function Prepare() {
  return (
    <Screen kind="tab" title="Make a plan before you need one." subtitle="Small steps now can make a hard day easier.">
      <NoticeCard tone="information" title="Not available yet" text="Preparation tools are not in this version." />
    </Screen>
  );
}
