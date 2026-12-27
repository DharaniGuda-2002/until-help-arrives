import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

// Expo Go has no native speech library, so loading it throws.
jest.mock('expo-speech-recognition', () => {
  throw new Error('Cannot find native module');
});

it('offers typing when the speech library is missing', async () => {
  await renderRouter('./app', { initialUrl: '/emergency/voice' });
  await fireEvent.press(screen.getByRole('button', { name: 'Start recording' }));
  expect(screen.getByRole('alert')).toHaveTextContent(/Voice is not available/);
  await fireEvent.press(screen.getByRole('link', { name: /^Prefer typing/ }));
  expect(screen).toHavePathname('/emergency/describe');
});
