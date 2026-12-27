import { printAsync } from 'expo-print';
import { useState } from 'react';
import { Text } from 'react-native';

import { Button } from '@/components/Button';
import { DetailCard } from '@/components/DetailCard';
import { Screen } from '@/components/Screen';
import {
  loadPlan,
  notFilledIn,
  planHtml,
  planLines,
  type EmergencyPlan,
} from '@/modules/prepare/plan';
import { SavedDetails } from '@/modules/prepare/SavedDetails';
import { useTheme } from '@/theme/ThemeProvider';
import { typography } from '@/theme/tokens';

function Preview({ plan }: { plan: EmergencyPlan }) {
  const { colors } = useTheme();
  const [hasFailed, setHasFailed] = useState(false);

  const print = async () => {
    setHasFailed(false);
    try {
      await printAsync({ html: planHtml(plan) });
    } catch {
      // iPhones also report a cancelled print this way.
      setHasFailed(true);
    }
  };

  return (
    <>
      {planLines(plan).map(({ title, text }) => (
        <DetailCard key={title} title={title} text={text || notFilledIn} selectable />
      ))}
      <Button label="Print or save as PDF" onPress={() => void print()} />
      {hasFailed && (
        <Text accessibilityRole="alert" style={[typography.label, { color: colors.emergency }]}>
          Your plan was not printed. It is still saved on this phone.
        </Text>
      )}
    </>
  );
}

export default function PrintPlan() {
  return (
    <Screen
      kind="stack"
      title="Printable plan"
      subtitle="Check the details, then print a copy for your household."
    >
      <SavedDetails load={loadPlan} errorText="Your saved plan could not be opened.">
        {(plan) => <Preview plan={plan} />}
      </SavedDetails>
    </Screen>
  );
}
