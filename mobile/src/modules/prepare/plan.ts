import * as database from '@/database/database';

export interface Contact {
  name: string;
  /** Shown as text only. The app never dials it. */
  phone: string;
}

/** Every detail is optional. It stays on the phone and is never sent. */
export interface EmergencyPlan {
  contacts: Contact[];
  nearbyPlace: string;
  distantPlace: string;
  evacuation: string;
  dependents: string;
}

const emptyPlan: EmergencyPlan = {
  contacts: [],
  nearbyPlace: '',
  distantPlace: '',
  evacuation: '',
  dependents: '',
};

export const planSections = [
  {
    id: 'contacts',
    title: 'Emergency contacts',
    description: 'Trusted people and phone numbers.',
  },
  {
    id: 'places',
    title: 'Meeting places',
    description: 'One nearby and one outside your area.',
  },
  {
    id: 'evacuation',
    title: 'Evacuation notes',
    description: 'Routes, transport and access needs.',
  },
  {
    id: 'dependents',
    title: 'Pets and dependents',
    description: 'Who helps and what must come with you?',
  },
] as const;

export type PlanSectionId = (typeof planSections)[number]['id'];

const sectionKeys: Record<PlanSectionId, readonly (keyof EmergencyPlan)[]> = {
  contacts: ['contacts'],
  places: ['nearbyPlace', 'distantPlace'],
  evacuation: ['evacuation'],
  dependents: ['dependents'],
};

/** Rejects if storage fails. */
export async function loadPlan(): Promise<EmergencyPlan> {
  const db = await database.getDatabase();
  const rows = await db.getAllAsync<{ content: string }>('SELECT content FROM emergency_plan');
  return Object.assign({}, emptyPlan, ...rows.map(({ content }) => JSON.parse(content)));
}

function trimmed(plan: EmergencyPlan): EmergencyPlan {
  return {
    contacts: plan.contacts
      .map(({ name, phone }) => ({ name: name.trim(), phone: phone.trim() }))
      .filter(({ name, phone }) => name || phone),
    nearbyPlace: plan.nearbyPlace.trim(),
    distantPlace: plan.distantPlace.trim(),
    evacuation: plan.evacuation.trim(),
    dependents: plan.dependents.trim(),
  };
}

/** Saves one section. An empty one is removed. Returns whether anything is saved. */
export async function saveSection(id: PlanSectionId, plan: EmergencyPlan): Promise<boolean> {
  const db = await database.getDatabase();
  const details = trimmed(plan);
  const keys = sectionKeys[id];
  if (keys.every((key) => details[key].length === 0)) {
    await db.runAsync('DELETE FROM emergency_plan WHERE section = ?', id);
    return false;
  }
  await db.runAsync(
    'INSERT OR REPLACE INTO emergency_plan (section, content, updated_at) VALUES (?, ?, ?)',
    id,
    JSON.stringify(Object.fromEntries(keys.map((key) => [key, details[key]]))),
    new Date().toISOString(),
  );
  return true;
}

/** The least a household needs to find each other. */
export const isPlanComplete = ({ contacts, nearbyPlace, distantPlace }: EmergencyPlan) =>
  contacts.length > 0 && Boolean(nearbyPlace || distantPlace);

const contactText = ({ name, phone }: Contact) => [name, phone].filter(Boolean).join(': ');

/** The plan as headings and text. Text is empty when nothing is saved. */
export function planLines(plan: EmergencyPlan): { title: string; text: string }[] {
  return [
    { title: 'Emergency contacts', text: plan.contacts.map(contactText).join('\n') },
    { title: 'Meeting place nearby', text: plan.nearbyPlace },
    { title: 'Meeting place outside your area', text: plan.distantPlace },
    { title: 'Evacuation notes', text: plan.evacuation },
    { title: 'Pets and dependents', text: plan.dependents },
  ];
}

/** One line for the plan overview, or undefined when the section is empty. */
export function sectionSummary(id: PlanSectionId, plan: EmergencyPlan): string | undefined {
  const parts = {
    contacts: plan.contacts.map(({ name, phone }) => name || phone),
    places: [plan.nearbyPlace, plan.distantPlace],
    evacuation: [plan.evacuation],
    dependents: [plan.dependents],
  }[id];
  return parts.filter(Boolean).join(', ') || undefined;
}

export const notFilledIn = 'Not filled in';

const escapes: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (character) => escapes[character]);

export function planHtml(plan: EmergencyPlan): string {
  const sections = planLines(plan).map(
    ({ title, text }) => `<h2>${title}</h2><p>${escapeHtml(text || notFilledIn)}</p>`,
  );
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Emergency plan</title>
<style>
body { font: 14pt sans-serif; margin: 2cm; }
h2 { font-size: 14pt; margin: 18pt 0 4pt; }
p { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
</style></head><body><h1>Emergency plan</h1>${sections.join('')}</body></html>`;
}
