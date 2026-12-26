import { NoticeCard } from '@/components/NoticeCard';

export const escalatedTitle = 'Call 911 yourself now.';
const disclaimer = 'This app does not call 911, dispatch responders or contact emergency services.';

/** Always shown in the emergency flow. Escalated situations get a direct instruction. */
export function DangerNotice({ escalated = false }: { escalated?: boolean }) {
  return escalated ? (
    <NoticeCard
      tone="emergency"
      title={escalatedTitle}
      text={`This may be life-threatening. ${disclaimer}`}
    />
  ) : (
    <NoticeCard
      tone="emergency"
      title="In immediate danger? Call 911 yourself."
      text={disclaimer}
    />
  );
}
