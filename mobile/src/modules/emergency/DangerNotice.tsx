import { NoticeCard } from '@/components/NoticeCard';

import { escalatedTitle, useEmergency } from './EmergencyProvider';
import { escalateSituation } from './safety.rules';
import type { SituationId } from './situations';

const disclaimer = 'This app does not call 911, dispatch responders or contact emergency services.';

/** Escalated situations get a direct instruction. */
export function useDangerText(situationId?: SituationId): { title: string; text: string } {
  const { escalated } = useEmergency();
  return escalated || (situationId && escalateSituation(situationId).escalated)
    ? { title: escalatedTitle, text: `This may be life-threatening. ${disclaimer}` }
    : { title: 'In immediate danger? Call 911 yourself.', text: disclaimer };
}

/** Always shown in the emergency flow. */
export function DangerNotice({ situationId }: { situationId?: SituationId }) {
  return <NoticeCard tone="emergency" {...useDangerText(situationId)} />;
}
