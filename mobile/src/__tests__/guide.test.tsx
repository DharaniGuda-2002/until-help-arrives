import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import * as database from '@/database/database';
import * as bundled from '@/modules/knowledge/bundled-release';
import { installRelease } from '@/modules/knowledge/playbook.repository';
import { testRelease } from '@/test/release-fixture';

// escalation.test.tsx checks which wording each situation gets.
const danger = /Call 911 yourself/;

async function open(initialUrl: string) {
  await renderRouter('./app', { initialUrl });
}

function expectGuide() {
  expect(screen.getByText(danger)).toBeTruthy();
  expect(screen.getByText('TEST STEP ONE')).toBeTruthy();
  expect(screen.queryByText('No approved guide yet')).toBeNull();
}

afterEach(() => jest.restoreAllMocks());

describe('with no approved playbook', () => {
  it('shows the fallback', async () => {
    await open('/emergency/guide/kitchen_fire');
    expect(await screen.findByText('No approved guide yet')).toBeTruthy();
  });

  it('reads the bundled release when the database cannot be opened', async () => {
    jest.spyOn(database, 'getDatabase').mockRejectedValue(new Error('disk full'));
    jest.replaceProperty(bundled, 'bundledRelease', testRelease());
    await open('/emergency/guide/kitchen_fire');
    await screen.findByText('TEST STEP ONE');
    expectGuide();
  });

  it('shows the fallback when both the database and the bundle have no guide', async () => {
    jest.spyOn(database, 'getDatabase').mockRejectedValue(new Error('disk full'));
    await open('/emergency/guide/kitchen_fire');
    expect(await screen.findByText('No approved guide yet')).toBeTruthy();
  });

  it('keeps the 911 reminder visible while the guide loads', async () => {
    jest.spyOn(database, 'getDatabase').mockReturnValue(new Promise(() => {}));
    await open('/emergency/guide/kitchen_fire');
    expect(screen.getByText(danger)).toBeTruthy();
    expect(screen.getByText('Opening saved guide…')).toBeTruthy();
  });
});

describe('with an approved playbook', () => {
  beforeAll(async () => {
    await installRelease(await database.getDatabase(), testRelease());
  });

  it('shows numbered steps with their sources, what to avoid and the review date', async () => {
    await open('/emergency/guide/kitchen_fire');
    await screen.findByText('TEST STEP ONE');
    expectGuide();
    expect(screen.getByLabelText('Step 1. TEST STEP ONE. Source: Test Org One')).toBeTruthy();
    expect(
      screen.getByLabelText('Step 2. TEST STEP TWO. Source: Test Org One, Test Org Two'),
    ).toBeTruthy();
    expect(screen.getByLabelText('Avoid. TEST AVOID. Source: Test Org Two')).toBeTruthy();
    expect(screen.getByText('Saved information — last verified January 1, 2026')).toBeTruthy();
  });

  it('links to the exact source pages', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await open('/emergency/guide/kitchen_fire');
    await fireEvent.press(await screen.findByRole('link', { name: /^Test Org One/ }));
    expect(openURL).toHaveBeenCalledWith('https://www.ready.gov/test-one');
  });

  it.each(['other_fire', 'gas_leak', 'flooding', 'unknown'])(
    'never shows it for %s',
    async (id) => {
      await open(`/emergency/guide/${id}`);
      expect(await screen.findByText('No approved guide yet')).toBeTruthy();
      expect(screen.queryByText(/TEST STEP/)).toBeNull();
    },
  );

  it('tells Home how many guides are saved', async () => {
    await open('/');
    expect(await screen.findByText('Offline guides saved: 1')).toBeTruthy();
  });
});
