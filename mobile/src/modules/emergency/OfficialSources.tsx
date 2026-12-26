import ExternalLink from 'lucide-react-native/icons/external-link';
import { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { LinkRow } from '@/components/LinkRow';
import { hostnameOf } from '@/modules/knowledge/trusted-hosts';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

interface OfficialSourcesProps {
  sources: readonly { name: string; url: string }[];
}

export function OfficialSources({ sources }: OfficialSourcesProps) {
  const { colors } = useTheme();
  const [failedHost, setFailedHost] = useState<string | null>(null);

  async function open(url: string) {
    setFailedHost(null);
    try {
      await Linking.openURL(url);
    } catch {
      setFailedHost(hostnameOf(url));
    }
  }

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[typography.caption, { color: colors.textMuted }]}>
        OFFICIAL SOURCES
      </Text>
      {sources.map(({ name, url }) => (
        <LinkRow
          key={url}
          title={name}
          description={`${hostnameOf(url)} · needs internet`}
          icon={ExternalLink}
          onPress={() => open(url)}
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
