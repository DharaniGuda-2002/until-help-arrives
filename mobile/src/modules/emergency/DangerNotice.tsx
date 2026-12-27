import { NoticeCard } from '@/components/NoticeCard';

import { escalatedTitle, useEmergency } from './EmergencyProvider';
import { escalateSituation } from './safety.rules';
import type { SituationId } from './situations';

const disclaimer = 'This app does not call 911, dispatch responders or contact emergency services.';

/** Always shown in the emergency flow. Escalated situations get a direct instruction. */
export function DangerNotice({ situationId }: { situationId?: SituationId }) {
  const { escalated } = useEmergency();
  return escalated || (situationId && escalateSituation(situationId).escalated) ? (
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
