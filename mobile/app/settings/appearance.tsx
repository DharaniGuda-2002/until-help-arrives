import { ChoiceRow } from '@/components/ChoiceRow';
import { Screen } from '@/components/Screen';
import { SaveProblem } from '@/modules/settings/SaveProblem';
import { useSaveSetting, useSettings } from '@/modules/settings/settings';

const options = [
  { value: 'system', label: 'System default' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const;

export default function Appearance() {
  const { theme } = useSettings();
  const { save, hasFailed } = useSaveSetting();
  return (
    <Screen
      kind="stack"
      title="Appearance"
      subtitle="System default follows your phone’s light or dark mode."
    >
      <ChoiceRow
        label="Appearance"
        options={options}
        value={theme}
        onChange={(value) => void save('theme', value)}
      />
      {hasFailed && <SaveProblem />}
    </Screen>
  );
}
