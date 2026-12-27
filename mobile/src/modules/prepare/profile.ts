import * as database from '@/database/database';

export const homeAreas = ['raleigh', 'durham', 'wake_county', 'durham_county'] as const;
export type HomeArea = (typeof homeAreas)[number];

export const pets = ['dog', 'cat', 'other'] as const;
export type Pet = (typeof pets)[number];

/** Every detail is optional. It stays on the phone and is never sent. */
export interface HouseholdProfile {
  homeArea: HomeArea | null;
  people: number | null;
  pets: Pet[];
  accessNotes: string;
}

export const emptyProfile: HouseholdProfile = {
  homeArea: null,
  people: null,
  pets: [],
  accessNotes: '',
};

const isEmpty = ({ homeArea, people, pets, accessNotes }: HouseholdProfile) =>
  !homeArea && !people && pets.length === 0 && !accessNotes.trim();

/** Null when nothing is saved. Rejects if storage fails. */
export async function loadProfile(): Promise<HouseholdProfile | null> {
  const db = await database.getDatabase();
  const row = await db.getFirstAsync<{ content: string }>('SELECT content FROM household_profile');
  return row && { ...emptyProfile, ...JSON.parse(row.content) };
}

/** Saving an empty profile removes it. Returns whether a profile is saved. */
export async function saveProfile(profile: HouseholdProfile): Promise<boolean> {
  const db = await database.getDatabase();
  if (isEmpty(profile)) {
    await db.runAsync('DELETE FROM household_profile');
    return false;
  }
  await db.runAsync(
    'INSERT OR REPLACE INTO household_profile (id, content, updated_at) VALUES (1, ?, ?)',
    JSON.stringify({ ...profile, accessNotes: profile.accessNotes.trim() }),
    new Date().toISOString(),
  );
  return true;
}
