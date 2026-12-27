import { Button } from '@/components/Button';
import { NoticeCard } from '@/components/NoticeCard';

/** Keep in line with docs/PRIVACY_POLICY.md. */
export const retentionText =
  'They are normally deleted within 30 days, but can be kept for longer if they are flagged for breaking Anthropic’s usage policy or if the law requires it.';

/** Asked next to the full list, so it never stands between the user and help. */
export function AiConsent({ onAnswer }: { onAnswer: (answer: 'allowed' | 'declined') => void }) {
  return (
    <NoticeCard
      tone="information"
      title="Allow sending your words to Claude?"
      text={`Claude is an AI service made by Anthropic. It can suggest a situation. Your words go to our server and to Claude. ${retentionText} You can change this in Settings. Or choose from the list below.`}
    >
      <Button label="Allow" onPress={() => onAnswer('allowed')} />
      <Button label="Don’t allow" variant="secondary" onPress={() => onAnswer('declined')} />
    </NoticeCard>
  );
}
