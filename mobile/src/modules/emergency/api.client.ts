import { scenarioIds, type ScenarioId } from './situations';

export type InputMethod = 'text' | 'voice';

export interface Interpretation {
  /** Best match first, at most three. */
  scenarioIds: ScenarioId[];
  isUnclear: boolean;
  hasWarning: boolean;
}

const maxSuggestions = 3;
const maxLength = 2000;
// Longer than the server's own limit of two 10-second tries.
const timeoutMs = 25_000;

const apiUrl = () => process.env.EXPO_PUBLIC_API_URL;

/** Without a server address, the app makes no requests, and descriptions never leave the phone. */
export const hasServer = () => Boolean(apiUrl());

/** Rejects on any failure. The time limit includes reading the reply. */
export async function request<T>(
  path: string,
  limitMs: number,
  read: (response: Response) => Promise<T>,
  init?: RequestInit,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), limitMs);
  try {
    const response = await fetch(`${apiUrl()}/api/v1${path}`, { ...init, signal: controller.signal });
    if (!response.ok) throw new Error(`Server answered ${response.status}`);
    return await read(response);
  } finally {
    clearTimeout(timer);
  }
}

const isScenario = (value: unknown): value is ScenarioId =>
  scenarioIds.includes(value as ScenarioId);
const isList = (value: unknown): value is unknown[] => Array.isArray(value);

/** Resolves to null on any failure. The app then relies on its own rules and the full list. */
export async function interpretDescription(
  description: string,
  inputMethod: InputMethod,
): Promise<Interpretation | null> {
  try {
    const { candidateScenarios, possibleWarningSignals, requiresClarification } = await request(
      '/emergency/interpret',
      timeoutMs,
      (response) => response.json(),
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ description: description.slice(0, maxLength), inputMethod }),
      },
    );
    if (!isList(candidateScenarios) || !isList(possibleWarningSignals)) return null;
    const matches = [...new Set(candidateScenarios.filter(isScenario))];
    const isUnclear = requiresClarification === true;
    return {
      // Several are offered only as a question. Otherwise the best match is enough.
      scenarioIds: matches.slice(0, isUnclear ? maxSuggestions : 1),
      isUnclear,
      hasWarning: possibleWarningSignals.length > 0,
    };
  } catch {
    // Do not log: the error could contain the description.
    return null;
  }
}
