import { NoticeCard } from '@/components/NoticeCard';

export function PrivacyNotice() {
  return (
    <NoticeCard
      tone="information"
      title="Privacy"
      text="What you add here stays on this phone. The app never sends it. If you back up an iPhone, the backup may include it."
    />
  );
}
