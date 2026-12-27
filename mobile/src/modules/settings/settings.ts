import { useState, useSyncExternalStore } from 'react';

import * as database from '@/database/database';
import { cities, type City } from '@/modules/knowledge/release';
import type { ThemePreference } from '@/theme/ThemeProvider';

export interface Settings {
  theme: ThemePreference;
  /** Undefined means both cities. */
  city: City | undefined;
  /** Whether descriptions may be sent to Claude. Undefined until the user answers. */
  aiSharing: 'allowed' | 'declined' | undefined;
}

const defaults: Settings = {
  theme: 'system',
  city: undefined,
  aiSharing: undefined,
};
const themes = ['light', 'dark'] as const;
const aiAnswers = ['allowed', 'declined'] as const;

// Starts with the defaults, so that no screen waits for storage.
let settings = defaults;
const listeners = new Set<() => void>();

function update(next: Settings) {
  settings = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useSettings = () => useSyncExternalStore(subscribe, () => settings);

/** Never rejects. Anything that cannot be read or is not known gets its default. */
export async function loadSettings(): Promise<void> {
  try {
    const db = await database.getDatabase();
    const rows = await db.getAllAsync<{ name: string; value: string }>(
      'SELECT name, value FROM app_settings',
    );
    const saved = Object.fromEntries(rows.map(({ name, value }) => [name, value]));
    update({
      theme: themes.find((theme) => theme === saved.theme) ?? defaults.theme,
      city: cities.find((city) => city === saved.city),
      aiSharing: aiAnswers.find((answer) => answer === saved.aiSharing),
    });
  } catch {
    update(defaults);
  }
}

/** Changes the setting only after it is saved. Rejects if storage fails. */
export async function saveSetting<Name extends keyof Settings>(
  name: Name,
  value: Settings[Name],
): Promise<void> {
  const db = await database.getDatabase();
  if (value === defaults[name]) {
    await db.runAsync('DELETE FROM app_settings WHERE name = ?', name);
  } else {
    await db.runAsync(
      'INSERT OR REPLACE INTO app_settings (name, value) VALUES (?, ?)',
      name,
      value as string,
    );
  }
  update({ ...settings, [name]: value });
}

/** Saves a setting and remembers whether that failed. */
export function useSaveSetting() {
  const [hasFailed, setHasFailed] = useState(false);
  const save = async <Name extends keyof Settings>(name: Name, value: Settings[Name]) => {
    setHasFailed(false);
    await saveSetting(name, value).catch(() => setHasFailed(true));
  };
  return { save, hasFailed };
}

/** Starts with the saved city. A choice on a screen lasts until the saved city changes. */
export function useCityChoice() {
  const { city: saved } = useSettings();
  const [choice, setChoice] = useState<{ city: City | undefined; saved: City | undefined }>();
  const city = choice && choice.saved === saved ? choice.city : saved;
  return [city, (next: City | undefined) => setChoice({ city: next, saved })] as const;
}
