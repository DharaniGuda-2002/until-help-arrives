import { Stack } from 'expo-router';

import { EmergencyProvider } from '@/modules/emergency/EmergencyProvider';
import { useTheme } from '@/theme/ThemeProvider';

/** Leaving these screens removes the provider, which clears what the user entered. */
export default function EmergencyLayout() {
  const { colors } = useTheme();
  return (
    <EmergencyProvider>
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
      />
    </EmergencyProvider>
  );
}
