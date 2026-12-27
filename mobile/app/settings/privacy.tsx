import { StyleSheet, Text, View } from 'react-native';

import { ChoiceRow } from '@/components/ChoiceRow';
import { DetailCard } from '@/components/DetailCard';
import { Screen } from '@/components/Screen';
import { retentionText } from '@/modules/emergency/AiConsent';
import { hasServer } from '@/modules/emergency/api.client';
import { DeleteData } from '@/modules/settings/DeleteData';
import { SaveProblem } from '@/modules/settings/SaveProblem';
import { useSaveSetting, useSettings } from '@/modules/settings/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

const sharingOptions = [
  { value: 'allowed', label: 'Allow' },
  { value: 'declined', label: 'Don’t allow' },
] as const;

// Keep in line with docs/PRIVACY_POLICY.md.
const staying = [
  {
    title: 'What you save',
    text: 'Your profile, plan, kit, recovery tasks, practice results and settings. The app never sends them. Your plan leaves the app only if you print it or save it as a PDF. If you back up an iPhone, the backup may include them.',
  },
  {
    title: 'What is not saved',
    text: 'Your emergency description and brief are cleared when you leave Get Help Now. Your location is used once when you ask, and is never saved or sent.',
  },
];

const leaving = (isOnline: boolean) => [
  {
    title: 'Emergency descriptions',
    text: isOnline
      ? 'Only if you allow it below, your words go to our server and to Claude, an AI service made by Anthropic, to suggest a situation. ' + retentionText
      : 'This version does not send your descriptions.',
  },
  {
    title: 'Voice',
    text: 'Your phone may send the audio to Apple or Google to turn it into words. This app does not keep the audio.',
  },
  {
    title: 'Map',
    text: 'The map loads from OpenFreeMap, which sees your phone’s internet address and the area shown on the map.',
  },
  ...(isOnline
    ? [
        {
          title: 'Updates and weather alerts',
          text: 'The app asks our server for new guides and for alerts in both cities. It does not send your saved details or the city you chose.',
        },
      ]
    : []),
];

export default function Privacy() {
  const { colors } = useTheme();
  const { aiSharing } = useSettings();
  const { save, hasFailed } = useSaveSetting();
  const heading = (text: string) => (
    <Text accessibilityRole="header" style={[typography.caption, { color: colors.textMuted }]}>
      {text}
    </Text>
  );
  return (
    <Screen
      kind="stack"
      title="Privacy and data"
      subtitle="You do not need an account. This is what stays on your phone, and what can leave it."
    >
      <View style={styles.section}>
        {heading('STAYS ON THIS PHONE')}
        {staying.map((item) => (
          <DetailCard key={item.title} {...item} />
        ))}
      </View>
      <View style={styles.section}>
        {heading('CAN LEAVE THIS PHONE')}
        {leaving(hasServer()).map((item) => (
          <DetailCard key={item.title} {...item} />
        ))}
      </View>
      {hasServer() && (
        <View style={styles.section}>
          {heading('SENDING DESCRIPTIONS TO CLAUDE')}
          <ChoiceRow
            label="Sending descriptions to Claude"
            options={sharingOptions}
            value={aiSharing}
            onChange={(value) => void save('aiSharing', value)}
          />
          {hasFailed && <SaveProblem />}
        </View>
      )}
      <View style={styles.section}>
        {heading('DELETE')}
        <DeleteData />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ section: { gap: spacing.sm } });
