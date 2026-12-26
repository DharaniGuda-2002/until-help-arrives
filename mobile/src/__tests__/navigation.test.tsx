import { fireEvent, screen, within } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Linking, StyleSheet, useColorScheme } from 'react-native';

import { colors, minTouchTarget } from '@/theme/tokens';

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(() => 'light'),
}));

const helpButton = { name: 'Get Help Now' };

async function open(initialUrl: string) {
  await renderRouter('./app', { initialUrl });
}

async function press(role: 'button' | 'link' | 'tab', name: string | RegExp) {
  await fireEvent.press(screen.getByRole(role, { name }));
}

beforeEach(() => {
  (useColorScheme as jest.Mock).mockReturnValue('light');
});

describe('tabs', () => {
  it('offers exactly Home, Prepare and Map', async () => {
    await open('/');
    const names = screen.getAllByRole('tab').map((tab) => tab.props.accessibilityLabel);
    expect(names).toEqual(['Home', 'Prepare', 'Map']);
  });

  it.each([
    ['Prepare', '/prepare'],
    ['Map', '/map'],
  ])('opens %s and marks it selected', async (name, path) => {
    await open('/');
    await press('tab', name);
    expect(screen).toHavePathname(path);
    expect(screen.getByRole('tab', { name, selected: true })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Home', selected: false })).toBeTruthy();
  });
});

describe('Get Help Now', () => {
  it.each(['/', '/prepare', '/map', '/recovery'])('appears once on %s and opens it', async (url) => {
    await open(url);
    expect(screen.getAllByRole('button', helpButton)).toHaveLength(1);
    await press('button', 'Get Help Now');
    expect(screen).toHavePathname('/emergency');
  });

  it('tells the user to call 911 themselves and makes no call', async () => {
    const openURL = jest.spyOn(Linking, 'openURL');
    await open('/');
    await press('button', 'Get Help Now');
    expect(screen.getByText(/call 911 yourself/i)).toBeTruthy();
    expect(screen.getByText(/does not call 911/i)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /call 911/i })).toBeNull();
    expect(openURL).not.toHaveBeenCalled();
  });
});

describe('Home', () => {
  it.each([
    [/^Prepare your home/, '/prepare'],
    [/^Find nearby help/, '/map'],
    [/^Recover after an emergency/, '/recovery'],
  ])('row %s opens %s', async (name, path) => {
    await open('/');
    await press('link', name);
    expect(screen).toHavePathname(path);
  });

  it('does not claim guidance or alerts that do not exist yet', async () => {
    await open('/');
    expect(screen.getByText('Offline guide not available yet')).toBeTruthy();
    expect(screen.queryByText(/guide ready/i)).toBeNull();
    expect(screen.queryByText(/no active notices/i)).toBeNull();
  });

  it.each(['light', 'dark'] as const)('uses the %s theme', async (scheme) => {
    (useColorScheme as jest.Mock).mockReturnValue(scheme);
    await open('/');
    const title = screen.getByRole('header', { name: 'A little more prepared.' });
    expect(StyleSheet.flatten(title.props.style).color).toBe(colors[scheme].textPrimary);
  });

  it('keeps every control at least 48 high', async () => {
    await open('/');
    const controls = (['button', 'link', 'tab'] as const).flatMap((r) => screen.getAllByRole(r));
    expect(controls).toHaveLength(7);
    for (const control of controls) {
      const { minHeight } = StyleSheet.flatten(control.props.style);
      expect(minHeight).toBeGreaterThanOrEqual(minTouchTarget);
    }
  });
});

describe('Back', () => {
  it('returns to the previous screen', async () => {
    await open('/');
    await press('tab', 'Prepare');
    await press('button', 'Get Help Now');
    await press('button', 'Back');
    expect(screen).toHavePathname('/prepare');
  });

  it('goes Home when the screen was opened directly', async () => {
    await open('/emergency');
    await press('button', 'Back');
    expect(screen).toHavePathname('/');
  });
});

it('puts notice text next to its title', async () => {
  await open('/');
  const card = screen.getByTestId('notice-Around your area');
  expect(within(card).getByText(/check official sources/i)).toBeTruthy();
});
