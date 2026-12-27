import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Appearance, Linking, StyleSheet } from 'react-native';

import * as database from '@/database/database';
import { migrate } from '@/database/migrations';
import { installRelease } from '@/modules/knowledge/playbook.repository';
import { NodeDatabase } from '@/test/node-sqlite';
import { testRelease } from '@/test/release-fixture';
import { colors } from '@/theme/tokens';

let db: NodeDatabase;

beforeEach(async () => {
  db = new NodeDatabase();
  await migrate(db);
  jest.spyOn(database, 'getDatabase').mockResolvedValue(db);
  jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

const open = async (initialUrl: string) => {
  await renderRouter('./app', { initialUrl });
  await act(async () => {});
};
const press = async (role: 'link' | 'radio' | 'button', name: string | RegExp) => {
  await fireEvent.press(screen.getByRole(role, { name }));
  await act(async () => {});
};
const titleColor = (title: string) => StyleSheet.flatten(screen.getByText(title).props.style).color;
const chosen = (name: string) => screen.queryByRole('radio', { name, checked: true }) !== null;

describe('settings', () => {
  it('opens from Home, with Get Help Now and the offline notice', async () => {
    await open('/');
    await press('link', /^Settings/);
    expect(screen).toHavePathname('/settings');
    expect(screen.getByText('Offline status')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Get Help Now' })).toBeTruthy();
  });

  it.each([
    [/^Appearance/, '/settings/appearance'],
    [/^Offline emergency guides/, '/settings/guides'],
    [/^Location preferences/, '/settings/location'],
  ])('has a row for %s', async (name, path) => {
    await open('/settings');
    await press('link', name);
    expect(screen).toHavePathname(path);
  });
});

describe('appearance', () => {
  it('follows the phone until the user chooses', async () => {
    await open('/settings/appearance');
    expect(chosen('System default')).toBe(true);
  });

  it('changes right away and is kept after a restart', async () => {
    await open('/settings/appearance');
    await press('radio', 'Dark');
    expect(titleColor('Appearance')).toBe(colors.dark.textPrimary);
    // The keyboard and system windows follow it too.
    expect(Appearance.setColorScheme).toHaveBeenLastCalledWith('dark');
    await screen.unmount();
    await open('/settings/appearance');
    expect(chosen('Dark')).toBe(true);
    expect(titleColor('Appearance')).toBe(colors.dark.textPrimary);
    await press('radio', 'System default');
    expect(titleColor('Appearance')).toBe(colors.light.textPrimary);
  });

  it('keeps the old choice when the new one cannot be saved, and says so', async () => {
    await open('/settings/appearance');
    jest.spyOn(db, 'runAsync').mockRejectedValue(new Error('disk full'));
    await press('radio', 'Dark');
    expect(chosen('System default')).toBe(true);
    expect(titleColor('Appearance')).toBe(colors.light.textPrimary);
    expect(screen.getByRole('alert')).toHaveTextContent(/could not be saved/);
  });

  it('ignores a saved value that it does not know', async () => {
    await db.runAsync("INSERT INTO app_settings (name, value) VALUES ('theme', 'purple')");
    await open('/settings/appearance');
    expect(chosen('System default')).toBe(true);
  });
});

describe('city', () => {
  it('is the starting choice on the map and alerts, which can still be changed', async () => {
    await open('/settings/location');
    expect(chosen('Raleigh–Durham')).toBe(true);
    await press('radio', 'Durham');
    await screen.unmount();
    await open('/map');
    expect(chosen('Durham')).toBe(true);
    await press('radio', 'Raleigh');
    expect(chosen('Raleigh')).toBe(true);
    await screen.unmount();
    await open('/alerts');
    expect(chosen('Durham')).toBe(true);
  });

  it('replaces an earlier choice on a map that is still open', async () => {
    await open('/map');
    await press('radio', 'Raleigh');
    const { router } = jest.requireActual<typeof import('expo-router')>('expo-router');
    await act(async () => router.push('/settings/location'));
    await press('radio', 'Durham');
    await act(async () => router.back());
    expect(screen).toHavePathname('/map');
    expect(chosen('Durham')).toBe(true);
  });

  it('can go back to both cities', async () => {
    await open('/settings/location');
    await press('radio', 'Durham');
    await press('radio', 'Raleigh–Durham');
    await screen.unmount();
    await open('/map');
    expect(chosen('Raleigh–Durham')).toBe(true);
  });

  it('opens the phone settings for location access, or says how', async () => {
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
    await open('/settings/location');
    await press('button', 'Open phone settings');
    expect(openSettings).toHaveBeenCalled();
    openSettings.mockRejectedValue(new Error('no'));
    await press('button', 'Open phone settings');
    expect(screen.getByRole('alert')).toHaveTextContent(/settings/);
  });
});

describe('saved guides', () => {
  it('says when there are none', async () => {
    await open('/settings/guides');
    expect(screen.getByText('No saved guides yet')).toBeTruthy();
  });

  it('lists each guide with its review date', async () => {
    await installRelease(db, testRelease());
    await open('/settings/guides');
    expect(screen.getByText('Test guide v2')).toBeTruthy();
    expect(screen.getByText('Reviewed January 1, 2026')).toBeTruthy();
    expect(screen.queryByText('No saved guides yet')).toBeNull();
  });
});

it('uses the defaults and still opens emergency help when settings cannot be read', async () => {
  jest.spyOn(database, 'getDatabase').mockRejectedValue(new Error('broken'));
  await open('/emergency');
  expect(screen.getByText(/Call 911 yourself/)).toBeTruthy();
  await screen.unmount();
  await open('/map');
  expect(chosen('Raleigh–Durham')).toBe(true);
});
