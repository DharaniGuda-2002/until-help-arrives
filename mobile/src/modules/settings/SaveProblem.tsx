import { Text } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { typography } from '@/theme/tokens';

export function SaveProblem() {
  const { colors } = useTheme();
  return (
    <Text accessibilityRole="alert" style={[typography.label, { color: colors.emergency }]}>
      That change could not be saved. Try again.
    </Text>
  );
}
