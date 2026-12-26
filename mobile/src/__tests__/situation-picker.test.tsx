import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Linking } from 'react-native';

// escalation.test.tsx checks which wording each situation gets.
const danger = /Call 911 yourself/;

async function open(initialUrl: string) {
  await renderRouter('./app', { initialUrl });
}

async function choose(name: RegExp) {
  await fireEvent.press(screen.getByRole('link', { name }));
}

function expectSafeFallback() {
  expect(screen.getByText(danger)).toBeTruthy();
  expect(screen.getByText('No approved guide yet')).toBeTruthy();
  expect(screen.queryByRole('button', { name: /call/i })).toBeNull();
}

let fetchSpy: jest.SpyInstance;

beforeEach(() => {
  fetchSpy = jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
});

afterEach(() => {
  expect(fetchSpy).not.toHaveBeenCalled();
  jest.restoreAllMocks();
});

describe('Get Help Now screen', () => {
  it.each([
    [/^Kitchen fire/, '/emergency/guide/kitchen_fire'],
    [/^Extreme heat/, '/emergency/guide/extreme_heat'],
    [/^Storm or power outage/, '/emergency/storm-outage'],
    [/^More situations/, '/emergency/category'],
  ])('%s opens %s', async (name, path) => {
    await open('/emergency');
    expect(screen.getByText(danger)).toBeTruthy();
    await choose(name);
    expect(screen).toHavePathname(path);
  });

  it('does not offer voice or text input before they work', async () => {
    await open('/emergency');
    expect(screen.queryByText(/speak it|start voice|type it/i)).toBeNull();
  });
});

describe('situation list', () => {
  it.each([
    [/^Kitchen fire/, '/emergency/guide/kitchen_fire'],
    [/^Other fire or smoke/, '/emergency/guide/other_fire'],
    [/^Extreme heat/, '/emergency/guide/extreme_heat'],
    [/^Storm or power outage/, '/emergency/storm-outage'],
    [/^Possible carbon monoxide/, '/emergency/guide/carbon_monoxide'],
    [/^Medical emergency/, '/emergency/guide/medical_emergency'],
    [/^Gas leak/, '/emergency/guide/gas_leak'],
  ])('%s opens %s', async (name, path) => {
    await open('/emergency/category');
    await choose(name);
    expect(screen).toHavePathname(path);
  });

  it('keeps the 911 reminder on the list', async () => {
    await open('/emergency/category');
    expect(screen.getByText(danger)).toBeTruthy();
  });
});

it.each([
  [/^Severe weather/, '/emergency/guide/severe_storm'],
  [/^Flooding/, '/emergency/guide/flooding'],
  [/^Power outage/, '/emergency/guide/power_outage'],
])('storm and outage: %s opens %s', async (name, path) => {
  await open('/emergency/storm-outage');
  expect(screen.getByText(danger)).toBeTruthy();
  await choose(name);
  expect(screen).toHavePathname(path);
});

describe('guide without an approved playbook', () => {
  it.each([
    ['kitchen_fire', 'Kitchen fire'],
    ['other_fire', 'Other fire or smoke'],
    ['extreme_heat', 'Extreme heat'],
    ['carbon_monoxide', 'Possible carbon monoxide'],
    ['severe_storm', 'Severe weather'],
    ['flooding', 'Flooding'],
    ['power_outage', 'Power outage'],
    ['medical_emergency', 'Medical emergency'],
    ['gas_leak', 'Gas leak'],
    ['not-a-scenario', 'Situation not recognized'],
  ])('%s shows the safe fallback', async (id, title) => {
    await open(`/emergency/guide/${id}`);
    expect(screen.getByRole('header', { name: title })).toBeTruthy();
    expectSafeFallback();
  });

  it('opens an official source only when tapped', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await open('/emergency/guide/flooding');
    expect(openURL).not.toHaveBeenCalled();
    await choose(/^National Weather Service.*internet/);
    expect(openURL).toHaveBeenCalledWith('https://www.weather.gov/');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('says so when a source cannot be opened', async () => {
    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no browser'));
    await open('/emergency/guide/flooding');
    await choose(/^National Weather Service/);
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByText(/could not open.*weather\.gov/i)).toBeTruthy();
  });
});
