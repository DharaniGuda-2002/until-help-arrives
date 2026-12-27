import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { syncGuides } from '@/modules/knowledge/knowledge.sync';
import { loadSettings, useSettings } from '@/modules/settings/settings';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

function ThemedStack() {
  const { scheme, colors } = useTheme();
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
      />
    </>
  );
}

export default function RootLayout() {
  // Fonts ship with the app. Render without waiting, so a font problem never blocks guidance.
  useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  const { theme } = useSettings();
  useEffect(() => {
    void loadSettings();
    void syncGuides();
  }, []);
  return (
    <ThemeProvider preference={theme}>
      <ThemedStack />
    </ThemeProvider>
  );
}
