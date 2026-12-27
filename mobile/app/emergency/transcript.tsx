import { useRouter } from 'expo-router';

import { Button } from '@/components/Button';
import { DescriptionFlow } from '@/modules/emergency/DescriptionFlow';
import { useEmergency } from '@/modules/emergency/EmergencyProvider';

export default function Transcript() {
  const router = useRouter();
  const { transcript } = useEmergency();
  return (
    <DescriptionFlow
      inputMethod="voice"
      title="Did we get that right?"
      subtitle="Review the words before continuing. Edit anything that is incorrect or missing."
      label="What you said"
      initialText={transcript}
      submitLabel="Use this description"
      privacyText="This app does not send or save these words."
    >
      <Button
        label="Record again"
        variant="secondary"
        onPress={() => router.dismissTo('/emergency/voice')}
      />
    </DescriptionFlow>
  );
}
