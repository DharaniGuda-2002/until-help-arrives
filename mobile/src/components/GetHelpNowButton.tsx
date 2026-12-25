import { useRouter } from 'expo-router';

import { Button } from './Button';

export function GetHelpNowButton() {
  const router = useRouter();
  return (
    <Button label="Get Help Now" variant="emergency" onPress={() => router.push('/emergency')} />
  );
}
