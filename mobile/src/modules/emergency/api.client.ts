import { scenarioIds, type ScenarioId } from './situations';

export interface Interpretation {
  scenarioId: ScenarioId | null;
  hasWarning: boolean;
}

const maxLength = 2000;
// Longer than the server's own limit of two 10-second tries.
const timeoutMs = 25_000;

const apiUrl = () => process.env.EXPO_PUBLIC_API_URL;

/** Without a server address, descriptions never leave the phone. */
export const canInterpret = () => Boolean(apiUrl());

const isList = (value: unknown): value is unknown[] => Array.isArray(value);

/** Resolves to null on any failure. The app then relies on its own rules and the full list. */
export async function interpretDescription(description: string): Promise<Interpretation | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${apiUrl()}/api/v1/emergency/interpret`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ description: description.slice(0, maxLength), inputMethod: 'text' }),
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const { candidateScenarios, possibleWarningSignals } = await response.json();
    if (!isList(candidateScenarios) || !isList(possibleWarningSignals)) return null;
    return {
      scenarioId: scenarioIds.find((id) => id === candidateScenarios[0]) ?? null,
      hasWarning: possibleWarningSignals.length > 0,
    };
  } catch {
    // Do not log: the error could contain the description.
    return null;
  } finally {
    clearTimeout(timer);
  }
}
