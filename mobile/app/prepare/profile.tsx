import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { CheckRow } from '@/components/CheckRow';
import { ChoiceRow } from '@/components/ChoiceRow';
import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { PeopleStepper } from '@/modules/prepare/PeopleStepper';
import {
  emptyProfile,
  loadProfile,
  saveProfile,
  type HouseholdProfile,
  type Pet,
} from '@/modules/prepare/profile';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

const areaOptions = [
  { value: null, label: 'Not set' },
  { value: 'raleigh', label: 'Raleigh' },
  { value: 'durham', label: 'Durham' },
  { value: 'wake_county', label: 'Wake County' },
  { value: 'durham_county', label: 'Durham County' },
] as const;

const petOptions: readonly { pet: Pet; label: string }[] = [
  { pet: 'dog', label: 'Dog' },
  { pet: 'cat', label: 'Cat' },
  { pet: 'other', label: 'Other pet' },
];

const resultText = {
  saved: 'Saved on this phone.',
  removed: 'Your saved profile was removed.',
  failed: 'Your profile could not be saved. Try again.',
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[typography.label, { color: colors.textPrimary }]}>
        {title.toUpperCase()}
      </Text>
      {children}
    </View>
  );
}

function ProfileForm({ saved }: { saved: HouseholdProfile }) {
  const { colors } = useTheme();
  const [profile, setProfile] = useState(saved);
  const [result, setResult] = useState<keyof typeof resultText | null>(null);

  const edit = (change: Partial<HouseholdProfile>) => {
    setProfile({ ...profile, ...change });
    setResult(null);
  };
  const save = async () => {
    try {
      setResult((await saveProfile(profile)) ? 'saved' : 'removed');
    } catch {
      setResult('failed');
    }
  };

  return (
    <>
      <Section title="Where do you live?">
        <ChoiceRow
          label="Where do you live?"
          options={areaOptions}
          value={profile.homeArea}
          onChange={(homeArea) => edit({ homeArea })}
        />
      </Section>
      <Section title="Household size">
        <PeopleStepper people={profile.people} onChange={(people) => edit({ people })} />
      </Section>
      <Section title="Pets">
        {petOptions.map(({ pet, label }) => (
          <CheckRow
            key={pet}
            label={label}
            isChecked={profile.pets.includes(pet)}
            onChange={(isChecked) =>
              edit({
                pets: isChecked
                  ? [...profile.pets, pet]
                  : profile.pets.filter((other) => other !== pet),
              })
            }
          />
        ))}
      </Section>
      <TextField
        label="Access or communication needs"
        placeholder="Optional notes"
        value={profile.accessNotes}
        onChangeText={(accessNotes) => edit({ accessNotes })}
      />
      <NoticeCard
        tone="information"
        title="Privacy"
        text="What you add here stays on this phone. The app never sends it. If you back up an iPhone, the backup may include it."
      />
      <Button label="Save household profile" onPress={() => void save()} />
      {result && (
        <Text
          accessibilityRole={result === 'failed' ? 'alert' : undefined}
          accessibilityLiveRegion="polite"
          style={[
            typography.label,
            { color: result === 'failed' ? colors.emergency : colors.textPrimary },
          ]}
        >
          {resultText[result]}
        </Text>
      )}
    </>
  );
}

export default function Profile() {
  const { colors } = useTheme();
  const [saved, setSaved] = useState<HouseholdProfile>();
  const [hasFailed, setHasFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    loadProfile().then(
      (profile) => {
        if (current) setSaved(profile ?? emptyProfile);
      },
      () => {
        if (current) setHasFailed(true);
      },
    );
    return () => {
      current = false;
    };
  }, [attempt]);

  return (
    <Screen
      kind="stack"
      title="Household profile"
      subtitle="Only add what will help your plan. Every detail is optional."
    >
      {saved && <ProfileForm saved={saved} />}
      {hasFailed && (
        <>
          <Text accessibilityRole="alert" style={[typography.body, { color: colors.emergency }]}>
            Your saved profile could not be opened.
          </Text>
          <Button
            label="Try again"
            onPress={() => {
              setHasFailed(false);
              setAttempt(attempt + 1);
            }}
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({ section: { gap: spacing.sm } });
