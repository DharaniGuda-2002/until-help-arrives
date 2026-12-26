import ExternalLink from 'lucide-react-native/icons/external-link';
import { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { LinkRow } from '@/components/LinkRow';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

import { officialSources } from './situations';

export function OfficialSources() {
  const { colors } = useTheme();
  const [failedHost, setFailedHost] = useState<string | null>(null);

  async function open(source: (typeof officialSources)[number]) {
    setFailedHost(null);
    try {
      await Linking.openURL(source.url);
    } catch {
      setFailedHost(source.hostname);
    }
  }

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[typography.caption, { color: colors.textMuted }]}>
        OFFICIAL SOURCES
      </Text>
      {officialSources.map((source) => (
        <LinkRow
          key={source.hostname}
          title={source.name}
          description={`${source.hostname} · needs internet`}
          icon={ExternalLink}
          onPress={() => open(source)}
        />
      ))}
      {failedHost && (
        <Text accessibilityRole="alert" style={[typography.label, { color: colors.emergency }]}>
          {`Could not open the page. Visit ${failedHost} in a browser.`}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ section: { gap: spacing.sm } });
