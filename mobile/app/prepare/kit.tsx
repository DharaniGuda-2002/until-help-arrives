import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CheckRow } from '@/components/CheckRow';
import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { OfficialSources } from '@/modules/emergency/OfficialSources';
import {
  kitSections,
  kitSize,
  loadKit,
  saveKitItem,
  type KitProgress,
} from '@/modules/prepare/kit';
import { SavedDetails } from '@/modules/prepare/SavedDetails';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

const sources = [{ name: 'Ready.gov: amounts and full list', url: 'https://www.ready.gov/kit' }];

const formatDay = (time: string) =>
  new Date(time).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

function withItem(checked: ReadonlySet<string>, id: string, isChecked: boolean) {
  const next = new Set(checked);
  if (isChecked) next.add(id);
  else next.delete(id);
  return next;
}

function Checklist({ saved }: { saved: KitProgress }) {
  const { colors } = useTheme();
  const [checked, setChecked] = useState(saved.checked);
  const [lastChangedAt, setLastChangedAt] = useState(saved.lastChangedAt);
  const [hasFailed, setHasFailed] = useState(false);

  const change = async (id: string, isChecked: boolean) => {
    setHasFailed(false);
    setChecked((current) => withItem(current, id, isChecked));
    const now = new Date().toISOString();
    try {
      await saveKitItem(id, isChecked, now);
      setLastChangedAt(now);
    } catch {
      setChecked((current) => withItem(current, id, !isChecked));
      setHasFailed(true);
    }
  };

  const progress = `${checked.size} of ${kitSize} essentials checked.`;
  return (
    <>
      <NoticeCard
        tone="primary"
        title="Kit progress"
        text={lastChangedAt ? `${progress} Last changed ${formatDay(lastChangedAt)}.` : progress}
      />
      {hasFailed && (
        <Text accessibilityRole="alert" style={[typography.label, { color: colors.emergency }]}>
          That change could not be saved. Try again.
        </Text>
      )}
      {kitSections.map(({ title, items }) => (
        <View key={title} style={styles.section}>
          <Text
            accessibilityRole="header"
            style={[typography.caption, { color: colors.textMuted }]}
          >
            {title.toUpperCase()}
          </Text>
          {items.map((item) => (
            <CheckRow
              key={item.id}
              label={item.title}
              description={item.description}
              isChecked={checked.has(item.id)}
              onChange={(isChecked) => void change(item.id, isChecked)}
            />
          ))}
        </View>
      ))}
      <OfficialSources sources={sources} />
    </>
  );
}

export default function Kit() {
  return (
    <Screen
      kind="stack"
      title="Build your emergency kit"
      subtitle="A simple checklist you can complete over time. It is saved on this phone."
    >
      <SavedDetails load={loadKit} errorText="Your saved checklist could not be opened.">
        {(saved) => <Checklist saved={saved} />}
      </SavedDetails>
    </Screen>
  );
}

const styles = StyleSheet.create({ section: { gap: spacing.sm } });
