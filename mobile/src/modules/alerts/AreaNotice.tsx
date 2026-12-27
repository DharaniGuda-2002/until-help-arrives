import { useRouter } from 'expo-router';

import { Button } from '@/components/Button';
import { NoticeCard } from '@/components/NoticeCard';
import { hasServer } from '@/modules/emergency/api.client';

import { statusText, useAlerts } from './alerts';

/** The "Around your area" card on Home. */
export function AreaNotice() {
  const router = useRouter();
  const summary = useAlerts();
  if (!hasServer()) {
    return (
      <NoticeCard
        tone="information"
        title="Around your area"
        text="Local notices are not available in this version. Check official sources for current alerts."
      />
    );
  }
  const names = [...new Set(summary.alerts.map(({ event }) => event))].join(', ');
  const status = statusText(summary);
  return (
    <NoticeCard
      tone={names ? 'warning' : 'information'}
      title="Around your area"
      text={names ? `${names}. ${status}` : status}
    >
      <Button
        label="See weather alerts"
        variant="secondary"
        onPress={() => router.push('/alerts')}
      />
    </NoticeCard>
  );
}
