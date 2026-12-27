import * as database from '@/database/database';

interface KitItem {
  /** Saved on the phone. Never change it. */
  id: string;
  title: string;
  description: string;
}

// Owner-approved list, 2026-12-27. Every item is on a Ready.gov kit list.
export const kitSections: readonly { title: string; items: readonly KitItem[] }[] = [
  {
    title: 'Water & food',
    items: [
      { id: 'water', title: 'Drinking water', description: 'Store enough for household needs.' },
      { id: 'food', title: 'Non-perishable food', description: 'Include a manual can opener.' },
      {
        id: 'pets',
        title: 'Pet food and supplies',
        description: 'Plan for every animal in your home. No pets? Check it off.',
      },
    ],
  },
  {
    title: 'Light, power & signals',
    items: [
      {
        id: 'flashlight',
        title: 'Flashlight and batteries',
        description: 'Keep a backup light source.',
      },
      { id: 'radio', title: 'Radio', description: 'Battery-powered or hand-crank.' },
      { id: 'chargers', title: 'Chargers and power bank', description: 'Keep devices powered.' },
      { id: 'whistle', title: 'Whistle', description: 'To signal for help.' },
    ],
  },
  {
    title: 'Health & documents',
    items: [
      {
        id: 'first_aid',
        title: 'First aid supplies',
        description: 'Include household-specific needs.',
      },
      {
        id: 'medicines',
        title: 'Medicines and glasses',
        description: 'Prescriptions and other daily needs.',
      },
      {
        id: 'hygiene',
        title: 'Hygiene supplies',
        description: 'Moist towelettes and garbage bags.',
      },
      {
        id: 'documents',
        title: 'Important documents',
        description: 'Copies of IDs, insurance and bank records.',
      },
      { id: 'cash', title: 'Cash', description: 'In case cards do not work.' },
    ],
  },
];

const itemIds = kitSections.flatMap(({ items }) => items.map(({ id }) => id));
export const kitSize = itemIds.length;

export interface KitProgress {
  checked: ReadonlySet<string>;
  lastChangedAt: string | null;
}

export const isKitComplete = ({ checked }: KitProgress) => checked.size === kitSize;

/** Rejects if storage fails. */
export async function loadKit(): Promise<KitProgress> {
  const db = await database.getDatabase();
  const rows = await db.getAllAsync<{ id: string; isChecked: number; changedAt: string }>(
    'SELECT item_id AS id, is_checked AS isChecked, changed_at AS changedAt FROM kit_progress',
  );
  const known = rows.filter(({ id }) => itemIds.includes(id));
  return {
    checked: new Set(known.filter(({ isChecked }) => isChecked).map(({ id }) => id)),
    lastChangedAt: known.map(({ changedAt }) => changedAt).sort().at(-1) ?? null,
  };
}

export async function saveKitItem(id: string, isChecked: boolean, changedAt: string) {
  const db = await database.getDatabase();
  await db.runAsync(
    'INSERT OR REPLACE INTO kit_progress (item_id, is_checked, changed_at) VALUES (?, ?, ?)',
    id,
    isChecked ? 1 : 0,
    changedAt,
  );
}
