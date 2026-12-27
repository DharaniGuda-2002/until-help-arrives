import { useState } from 'react';
import { Text } from 'react-native';

import { Button } from '@/components/Button';
import { NoticeCard } from '@/components/NoticeCard';
import { useTheme } from '@/theme/ThemeProvider';
import { typography } from '@/theme/tokens';

import { deletePersonalData } from './delete-data';

export function DeleteData() {
  const { colors } = useTheme();
  const [status, setStatus] = useState<'idle' | 'asking' | 'deleted' | 'failed'>('idle');

  const confirm = () =>
    deletePersonalData().then(
      () => setStatus('deleted'),
      () => setStatus('failed'),
    );

  if (status === 'asking') {
    // Not red, so that it is never taken for Get Help Now below it.
    return (
      <NoticeCard
        tone="warning"
        title="Delete everything you saved?"
        text="This deletes your profile, plan, kit, recovery tasks, practice results and settings. You cannot undo it. Emergency guides stay. Printed copies and phone backups do not change."
      >
        <Button label="Delete everything" onPress={() => void confirm()} />
        <Button label="Keep my data" variant="secondary" onPress={() => setStatus('idle')} />
      </NoticeCard>
    );
  }
  return (
    <>
      {status === 'deleted' && (
        <Text
          accessibilityLiveRegion="polite"
          style={[typography.label, { color: colors.textPrimary }]}
        >
          Your saved data was deleted from this phone.
        </Text>
      )}
      {status === 'failed' && (
        <Text accessibilityRole="alert" style={[typography.label, { color: colors.emergency }]}>
          Nothing was deleted, because something went wrong. Try again.
        </Text>
      )}
      <Button label="Delete my data" variant="secondary" onPress={() => setStatus('asking')} />
    </>
  );
}
