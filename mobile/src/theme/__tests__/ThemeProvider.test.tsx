import { render, screen } from '@testing-library/react-native';
import { Text, useColorScheme } from 'react-native';

import { ThemeProvider, useTheme, type ThemePreference } from '../ThemeProvider';
import { colors } from '../tokens';

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(),
}));

const systemScheme = useColorScheme as jest.Mock;

function Probe() {
  const theme = useTheme();
  return <Text>{`${theme.scheme} ${theme.colors.background}`}</Text>;
}

async function renderWith(system: string | null | undefined, preference?: ThemePreference) {
  systemScheme.mockReturnValue(system);
  await render(
    <ThemeProvider preference={preference}>
      <Probe />
    </ThemeProvider>,
  );
}

describe('ThemeProvider', () => {
  it.each(['light', 'dark'] as const)('follows the system when it is %s', async (scheme) => {
    await renderWith(scheme);
    expect(screen.getByText(`${scheme} ${colors[scheme].background}`)).toBeTruthy();
  });

  it.each([
    ['dark', 'light'],
    ['light', 'dark'],
  ] as const)('honors a %s preference over a %s system', async (preference, system) => {
    await renderWith(system, preference);
    expect(screen.getByText(`${preference} ${colors[preference].background}`)).toBeTruthy();
  });

  it.each([null, undefined, 'unspecified'])('uses light when the system reports %s', async (s) => {
    await renderWith(s);
    expect(screen.getByText(`light ${colors.light.background}`)).toBeTruthy();
  });

  it('throws a clear error outside the provider', async () => {
    const quiet = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect((async () => render(<Probe />))()).rejects.toThrow(/ThemeProvider/);
    quiet.mockRestore();
  });
});
