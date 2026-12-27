import { DescriptionFlow } from '@/modules/emergency/DescriptionFlow';

export default function Describe() {
  return (
    <DescriptionFlow
      inputMethod="text"
      title="Tell us in your words."
      subtitle="A few details are enough to start."
      label="What happened? What can you see or feel?"
      placeholder="Example: There is smoke coming from the kitchen. The pan is still on the stove."
      submitLabel="Continue"
      privacyText="What you type stays on this phone and is not saved."
    />
  );
}
