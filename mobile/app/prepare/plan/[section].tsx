import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import {
  loadPlan,
  planSections,
  saveSection,
  type Contact,
  type EmergencyPlan,
  type PlanSectionId,
} from '@/modules/prepare/plan';
import { PrivacyNotice } from '@/modules/prepare/PrivacyNotice';
import { SaveButton } from '@/modules/prepare/SaveButton';
import { SavedDetails } from '@/modules/prepare/SavedDetails';
import { spacing } from '@/theme/tokens';

interface FieldsProps {
  plan: EmergencyPlan;
  edit: (change: Partial<EmergencyPlan>) => void;
}

function ContactFields({ plan, edit }: FieldsProps) {
  // Always shows one contact to fill in.
  const contacts = plan.contacts.length > 0 ? plan.contacts : [{ name: '', phone: '' }];
  const change = (index: number, part: Partial<Contact>) =>
    edit({ contacts: contacts.map((entry, i) => (i === index ? { ...entry, ...part } : entry)) });
  return (
    <>
      {contacts.map(({ name, phone }, index) => (
        <View key={index} style={styles.contact}>
          <TextField
            label={`Name of contact ${index + 1}`}
            value={name}
            onChangeText={(text) => change(index, { name: text })}
          />
          <TextField
            label={`Phone number of contact ${index + 1}`}
            value={phone}
            onChangeText={(text) => change(index, { phone: text })}
          />
          <Button
            label={`Remove contact ${index + 1}`}
            variant="secondary"
            onPress={() => edit({ contacts: contacts.filter((_, i) => i !== index) })}
          />
        </View>
      ))}
      <Button
        label="Add another contact"
        variant="secondary"
        onPress={() => edit({ contacts: [...contacts, { name: '', phone: '' }] })}
      />
    </>
  );
}

function PlaceFields({ plan, edit }: FieldsProps) {
  return (
    <>
      <TextField
        label="Nearby"
        value={plan.nearbyPlace}
        onChangeText={(nearbyPlace) => edit({ nearbyPlace })}
      />
      <TextField
        label="Outside your area"
        value={plan.distantPlace}
        onChangeText={(distantPlace) => edit({ distantPlace })}
      />
    </>
  );
}

function EvacuationFields({ plan, edit }: FieldsProps) {
  return (
    <TextField
      label="Evacuation notes"
      size="large"
      value={plan.evacuation}
      onChangeText={(evacuation) => edit({ evacuation })}
    />
  );
}

function DependentFields({ plan, edit }: FieldsProps) {
  return (
    <TextField
      label="Pets and dependents"
      size="large"
      value={plan.dependents}
      onChangeText={(dependents) => edit({ dependents })}
    />
  );
}

const fields = {
  contacts: ContactFields,
  places: PlaceFields,
  evacuation: EvacuationFields,
  dependents: DependentFields,
};

function SectionForm({ id, saved }: { id: PlanSectionId; saved: EmergencyPlan }) {
  const [plan, setPlan] = useState(saved);
  const Fields = fields[id];
  return (
    <>
      <Fields plan={plan} edit={(change) => setPlan({ ...plan, ...change })} />
      <PrivacyNotice />
      <SaveButton
        label="Save emergency plan"
        value={plan}
        save={(value) => saveSection(id, value)}
      />
    </>
  );
}

export default function PlanSection() {
  const params = useLocalSearchParams<{ section: string }>();
  const section = planSections.find(({ id }) => id === params.section);
  if (!section) {
    return <Screen kind="stack" title="Not found" subtitle="Go back to your emergency plan." />;
  }
  return (
    <Screen kind="stack" title={section.title} subtitle={section.description}>
      <SavedDetails load={loadPlan} errorText="Your saved plan could not be opened.">
        {(saved) => <SectionForm id={section.id} saved={saved} />}
      </SavedDetails>
    </Screen>
  );
}

const styles = StyleSheet.create({ contact: { gap: spacing.sm } });
