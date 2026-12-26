import { NoticeCard } from '@/components/NoticeCard';

export function DangerNotice() {
  return (
    <NoticeCard
      tone="emergency"
      title="In immediate danger? Call 911 yourself."
      text="This app does not call 911, dispatch responders or contact emergency services."
    />
  );
}
