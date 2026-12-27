import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Linking, Platform } from 'react-native';

import * as database from '@/database/database';
import * as bundled from '@/modules/knowledge/bundled-release';
import { installRelease } from '@/modules/knowledge/playbook.repository';
import { testRelease } from '@/test/release-fixture';

const open = (initialUrl: string) => renderRouter('./app', { initialUrl });
const pressLink = (name: RegExp) => fireEvent.press(screen.getByRole('link', { name }));
const pressButton = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

afterEach(() => jest.restoreAllMocks());

describe('with no approved places', () => {
  it('says so and shows no sample places', async () => {
    await open('/map');
    await pressLink(/^Hospitals and urgent care/);
    expect(await screen.findByText('No verified places yet')).toBeTruthy();
    expect(screen.queryByRole('link', { name: /Test/ })).toBeNull();
  });

  it('uses the places that ship with the app when the database cannot be opened', async () => {
    jest.spyOn(database, 'getDatabase').mockRejectedValue(new Error('disk full'));
    jest.replaceProperty(bundled, 'bundledRelease', testRelease());
    await open('/map/group/medical');
    expect(await screen.findByText('Test Hospital')).toBeTruthy();
  });
});

describe('with approved places', () => {
  beforeAll(async () => {
    await installRelease(await database.getDatabase(), testRelease());
  });

  it('offers both cities, Raleigh and Durham, with both selected first', async () => {
    await open('/map');
    const names = screen.getAllByRole('radio').map((radio) => radio.props.accessibilityLabel);
    expect(names).toEqual(['Raleigh–Durham', 'Raleigh', 'Durham']);
    expect(screen.getByRole('radio', { name: 'Raleigh–Durham', checked: true })).toBeTruthy();
  });

  it('lists only the chosen group and city', async () => {
    await open('/map');
    await fireEvent.press(screen.getByRole('radio', { name: 'Durham' }));
    expect(screen.getByRole('radio', { name: 'Durham', checked: true })).toBeTruthy();
    await pressLink(/^Shelters and cooling centers/);
    expect(await screen.findByText('Test Cooling Center')).toBeTruthy();
    expect(screen.queryByText('Test Hospital')).toBeNull();
    await pressButton('Back');

    await pressLink(/^Hospitals and urgent care/);
    expect(await screen.findByText('No verified places yet')).toBeTruthy();
  });

  it('does not present saved places as open', async () => {
    await open('/map/group/medical');
    await screen.findByText('Test Hospital');
    expect(screen.getByText(/Availability unknown/)).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Get Help Now' })).toHaveLength(1);
  });

  it('shows the details of a place', async () => {
    await open('/map/group/medical');
    await screen.findByText('Test Hospital');
    await pressLink(/^Test Hospital/);
    expect(await screen.findByRole('header', { name: 'Hospital' })).toBeTruthy();
    expect(screen.getByText('Availability not confirmed')).toBeTruthy();
    expect(screen.getByText('1 Test Street, Raleigh, NC 27601').props.selectable).toBe(true);
    expect(screen.getByText('919-555-0100').props.selectable).toBe(true);
    expect(screen.getByText(/January 1, 2026/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /call/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /919/ })).toBeNull();
  });

  it('says when no phone number was verified', async () => {
    await open('/map/test-cooling');
    expect(await screen.findByText('No verified number saved.')).toBeTruthy();
  });

  it('opens the official listing', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await open('/map/test-hospital');
    await screen.findByText('Test Hospital');
    await pressLink(/^Official listing/);
    expect(openURL).toHaveBeenCalledWith('https://www.wake.gov/test-hospital');
  });

  it.each([
    ['ios', 'https://maps.apple.com/?daddr=1%20Test%20Street%2C%20Raleigh%2C%20NC%2027601'],
    ['android', 'geo:35.78,-78.64?q=1%20Test%20Street%2C%20Raleigh%2C%20NC%2027601'],
  ] as const)('hands the address to the maps app on %s', async (os, url) => {
    jest.replaceProperty(Platform, 'OS', os);
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await open('/map/test-hospital');
    await screen.findByText('Test Hospital');
    await pressButton('Open directions');
    expect(openURL).toHaveBeenCalledWith(url);
  });

  it('keeps the address when no maps app opens', async () => {
    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no app'));
    await open('/map/test-hospital');
    await screen.findByText('Test Hospital');
    await pressButton('Open directions');
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByText('1 Test Street, Raleigh, NC 27601')).toBeTruthy();
  });

  it.each(['/map/unknown', '/map/group/unknown'])('handles %s', async (url) => {
    await open(url);
    expect(await screen.findByText('Not found')).toBeTruthy();
  });
});
