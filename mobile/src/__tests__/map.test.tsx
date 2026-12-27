import { act, fireEvent, screen } from '@testing-library/react-native';
import * as Location from 'expo-location';
import { renderRouter } from 'expo-router/testing-library';

import * as database from '@/database/database';
import { installRelease } from '@/modules/knowledge/playbook.repository';
import { forgetPosition } from '@/modules/map/location.service';
import { testRelease } from '@/test/release-fixture';

const open = (initialUrl = '/map') => renderRouter('./app', { initialUrl });
// Screen readers skip the map, because the lists have the same places.
const hidden = { includeHiddenElements: true };
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const askPermission = jest.mocked(Location.requestForegroundPermissionsAsync);
const readPosition = jest.mocked(Location.getCurrentPositionAsync);

function allow(latitude: number, longitude: number) {
  askPermission.mockResolvedValue({ granted: true } as never);
  readPosition.mockResolvedValue({ coords: { latitude, longitude } } as never);
}

beforeAll(async () => {
  const release = testRelease();
  release.resources.push({
    ...release.resources[0],
    id: 'far-hospital',
    name: 'A Far Hospital',
    city: 'durham',
    latitude: 36.05,
    longitude: -78.95,
  });
  await installRelease(await database.getDatabase(), release);
});

beforeEach(() => {
  jest.clearAllMocks();
  askPermission.mockResolvedValue({ granted: false } as never);
  forgetPosition();
});

describe('map', () => {
  it('marks every saved place, and says where the map comes from', async () => {
    await open();
    expect(await screen.findByTestId('marker-test-hospital', hidden)).toBeTruthy();
    expect(screen.getByTestId('marker-test-hospital', hidden).props.lngLat).toEqual([-78.64, 35.78]);
    expect(screen.getByTestId('marker-test-cooling', hidden)).toBeTruthy();
    expect(screen.getByText(/OpenFreeMap/)).toBeTruthy();
    expect(screen.getByLabelText(/lists below have the same places/)).toBeTruthy();
  });

  it('follows the chosen area', async () => {
    await open();
    await screen.findByTestId('marker-test-hospital', hidden);
    const before = screen.getByTestId('camera', hidden).props.bounds;
    await fireEvent.press(screen.getByRole('radio', { name: 'Durham' }));
    expect(screen.queryByTestId('marker-test-hospital', hidden)).toBeNull();
    expect(screen.getByTestId('marker-test-cooling', hidden)).toBeTruthy();
    expect(screen.getByTestId('camera', hidden).props.bounds).not.toEqual(before);
  });

  it('opens the details of a marked place', async () => {
    await open();
    await fireEvent.press(await screen.findByTestId('marker-test-hospital', hidden));
    expect(screen).toHavePathname('/map/test-hospital');
  });

  it('keeps the lists when the map cannot load, and can try again', async () => {
    await open();
    await fireEvent(screen.getByTestId('map', hidden), 'didFailLoadingMap');
    expect(screen.queryByTestId('map', hidden)).toBeNull();
    expect(screen.getByText('Map not available')).toBeTruthy();
    expect(screen.getByRole('link', { name: /^Hospitals and urgent care/ })).toBeTruthy();
    await press('Try the map again');
    expect(screen.getByTestId('map', hidden)).toBeTruthy();
  });
});

describe('location', () => {
  it('is not asked for until the user taps', async () => {
    await open();
    await screen.findByTestId('marker-test-hospital', hidden);
    expect(askPermission).not.toHaveBeenCalled();
  });

  it('lists the nearest places first, with distances', async () => {
    allow(35.78, -78.65);
    await open();
    await press('Use my location');
    expect(await screen.findByText(/nearest places first/i)).toBeTruthy();
    await fireEvent.press(screen.getByRole('link', { name: /^Hospitals and urgent care/ }));
    const names = (await screen.findAllByRole('link', { name: /Hospital/ })).map(
      (row) => row.props.accessibilityLabel,
    );
    expect(names[0]).toMatch(/^Test Hospital\. Hospital · 0\.6 mi · 1 Test Street/);
    expect(names[1]).toMatch(/^A Far Hospital\. Hospital · 2\d mi · /);
  });

  it('marks the position but does not move the map to it, so it stays on the phone', async () => {
    allow(35.9, -78.7);
    await open();
    const before = screen.getByTestId('camera', hidden).props;
    await press('Use my location');
    expect((await screen.findByTestId('marker-you', hidden)).props.lngLat).toEqual([-78.7, 35.9]);
    expect(screen.getByTestId('camera', hidden).props).toEqual(before);
  });

  it('explains the choice of a city when permission is denied', async () => {
    await open();
    await press('Use my location');
    expect(await screen.findByRole('alert')).toHaveTextContent(/choose Raleigh or Durham/i);
    expect(readPosition).not.toHaveBeenCalled();
  });

  it('says so when the position cannot be read', async () => {
    askPermission.mockResolvedValue({ granted: true } as never);
    readPosition.mockRejectedValue(new Error('off'));
    await open();
    await press('Use my location');
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not find your location/i);
  });

  it('waits for the user to answer the permission question', async () => {
    allow(35.78, -78.65);
    askPermission.mockImplementation(async () => {
      await new Promise((resolve) => setTimeout(resolve, 60_000));
      return { granted: true } as never;
    });
    await open();
    await press('Use my location');
    await act(() => jest.advanceTimersByTimeAsync(60_000));
    expect(screen.getByText(/nearest places first/i)).toBeTruthy();
  });

  it('gives up when the position takes too long', async () => {
    askPermission.mockResolvedValue({ granted: true } as never);
    readPosition.mockReturnValue(new Promise(() => {}));
    await open();
    await press('Use my location');
    expect(screen.getByText('Finding your location…')).toBeTruthy();
    await act(() => jest.advanceTimersByTimeAsync(20_000));
    expect(screen.getByRole('alert')).toHaveTextContent(/could not find your location/i);
  });
});
