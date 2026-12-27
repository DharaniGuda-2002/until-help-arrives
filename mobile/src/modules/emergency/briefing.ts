export const briefFields = [
  { id: 'location', label: 'Location', unknown: 'Not provided' },
  { id: 'whatHappened', label: 'What happened', unknown: 'Not confirmed' },
  { id: 'peopleAffected', label: 'People affected', unknown: 'Not confirmed' },
  { id: 'symptomsOrHazards', label: 'Symptoms or hazards', unknown: 'Not confirmed' },
  { id: 'actionsTaken', label: 'Actions taken', unknown: 'Not confirmed' },
] as const;

export type BriefField = (typeof briefFields)[number]['id'];

/** A missing field was never entered. An empty one was cleared by the user. */
export type Brief = Partial<Record<BriefField, string>>;

export function listUnknown(brief: Brief): string | null {
  const labels = briefFields.filter(({ id }) => !brief[id]?.trim()).map(({ label }) => label);
  if (labels.length === 0) return null;
  const list = labels.join(', ').toLowerCase();
  return `${list[0]!.toUpperCase()}${list.slice(1)}. Confirm with dispatcher.`;
}
