import { screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

// Expo Go has no native map library, so loading it throws.
jest.mock('@maplibre/maplibre-react-native', () => {
  throw new Error('Cannot find native module');
});

it('keeps the lists when the map library is missing', async () => {
  await renderRouter('./app', { initialUrl: '/map' });
  expect(screen.getByText('Map not available')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Try the map again' })).toBeNull();
  expect(screen.getAllByRole('link')).toHaveLength(3);
});
