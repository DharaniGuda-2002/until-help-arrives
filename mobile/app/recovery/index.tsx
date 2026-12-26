import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';

// Placeholder until the Recovery workflow.
export default function Recovery() {
  return (
    <Screen kind="stack" title="Support after the emergency." subtitle="Find practical next steps as you recover.">
      <NoticeCard tone="information" title="Not available yet" text="Recovery resources are not in this version." />
    </Screen>
  );
}
