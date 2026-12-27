import { useSyncExternalStore } from 'react';

type LocationLibrary = typeof import('expo-location');

export interface Position {
  latitude: number;
  longitude: number;
}

export type LocationProblem = 'denied' | 'failed';

const timeoutMs = 20_000;

// Kept in memory only. Never save, log or send it.
let position: Position | undefined;
const listeners = new Set<() => void>();

function setPosition(value: Position | undefined) {
  position = value;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const forgetPosition = () => setPosition(undefined);

/** Where the phone was when the user last asked. Undefined if they have not. */
export const usePosition = () => useSyncExternalStore(subscribe, () => position);

/** The library has no time limit of its own. */
async function withTimeLimit<T>(work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Location timed out')), timeoutMs);
  });
  try {
    return await Promise.race([work, limit]);
  } finally {
    clearTimeout(timer);
  }
}

/** Reads the position once. Call only after the user taps. */
export async function findPosition(): Promise<LocationProblem | null> {
  try {
    // Loaded here so that a missing native library cannot break the lists.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const location = require('expo-location') as LocationLibrary;
    const { granted } = await location.requestForegroundPermissionsAsync();
    if (!granted) return 'denied';
    const { coords } = await withTimeLimit(
      location.getCurrentPositionAsync({ accuracy: location.Accuracy.Balanced }),
    );
    setPosition({ latitude: coords.latitude, longitude: coords.longitude });
    return null;
  } catch {
    return 'failed';
  }
}

const earthRadiusMiles = 3958.8;
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Straight-line distance, not the distance by road. */
export function milesBetween(a: Position, b: Position): number {
  const height = toRadians(b.latitude - a.latitude);
  const width = toRadians(b.longitude - a.longitude);
  const h =
    Math.sin(height / 2) ** 2 +
    Math.cos(toRadians(a.latitude)) * Math.cos(toRadians(b.latitude)) * Math.sin(width / 2) ** 2;
  return 2 * earthRadiusMiles * Math.asin(Math.sqrt(h));
}

export const formatMiles = (miles: number) =>
  `${miles < 10 ? miles.toFixed(1) : Math.round(miles)} mi`;
