import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';

// Placeholder until the emergency workflows. It must not contain unreviewed guidance.
export default function Emergency() {
  return (
    <Screen
      kind="emergency"
      title="What’s happening?"
      subtitle="Emergency guidance is not available in this version."
    >
      <NoticeCard
        tone="emergency"
        title="In immediate danger? Call 911 yourself."
        text="This app does not call 911, dispatch responders or contact emergency services."
      />
    </Screen>
  );
}
