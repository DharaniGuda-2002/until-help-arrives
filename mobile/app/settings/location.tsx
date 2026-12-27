import { useState } from 'react';
import { Linking, Text } from 'react-native';

import { Button } from '@/components/Button';
import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { CityPicker } from '@/modules/map/CityPicker';
import { SaveProblem } from '@/modules/settings/SaveProblem';
import { useSaveSetting, useSettings } from '@/modules/settings/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { typography } from '@/theme/tokens';

export default function LocationPreferences() {
  const { colors } = useTheme();
  const { city } = useSettings();
  const { save, hasFailed } = useSaveSetting();
  const [couldNotOpen, setCouldNotOpen] = useState(false);

  const openPhoneSettings = async () => {
    setCouldNotOpen(false);
    await Linking.openSettings().catch(() => setCouldNotOpen(true));
  };

  return (
    <Screen
      kind="stack"
      title="Location preferences"
      subtitle="The map and weather alerts open with this area. You can still change it there."
    >
      <CityPicker city={city} onChange={(next) => void save('city', next)} />
      {hasFailed && <SaveProblem />}
      <NoticeCard
        tone="information"
        title="Location access"
        text="The app reads your location only when you tap “Use my location” on the map. It is not saved or sent. You can turn access on or off in your phone’s settings."
      >
        <Button
          label="Open phone settings"
          variant="secondary"
          onPress={() => void openPhoneSettings()}
        />
      </NoticeCard>
      {couldNotOpen && (
        <Text accessibilityRole="alert" style={[typography.label, { color: colors.emergency }]}>
          Could not open them. Open your phone’s settings and find Until Help Arrives.
        </Text>
      )}
    </Screen>
  );
}
