import { useFocusEffect } from 'expo-router';
import { useCallback, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import * as database from '@/database/database';
import { hasServer, request } from '@/modules/emergency/api.client';
import { cities, type City } from '@/modules/knowledge/release';

const severities = ['Extreme', 'Severe', 'Moderate', 'Minor', 'Unknown'] as const;

export interface WeatherAlert {
  id: string;
  event: string;
  severity: (typeof severities)[number];
  area: string;
  sender: string;
  sentAt: string;
  startsAt: string;
  endsAt: string;
  /** Official text. Show it word for word. */
  description: string | null;
  instruction: string | null;
}

interface Check {
  alerts: WeatherAlert[];
  checkedAt: string;
}

interface AlertsState {
  checks: Partial<Record<City, Check>>;
  isChecking: boolean;
  /** When the state last changed. Decides what has ended and what is old. */
  now: number;
}

const timeoutMs = 15_000;
const refreshMs = 5 * 60_000;
/** After this, a check no longer counts as current. */
const currentMs = 10 * 60_000;

let state: AlertsState = { checks: {}, isChecking: false, now: 0 };
let hasLoaded = false;
let running: Promise<void> | null = null;
const listeners = new Set<() => void>();

function update(change: Partial<AlertsState>) {
  state = { ...state, ...change, now: Date.now() };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** For tests: behaves like a new launch. */
export function forgetAlerts() {
  hasLoaded = false;
  running = null;
  update({ checks: {}, isChecking: false });
}

const isText = (value: unknown) => typeof value === 'string';
const isTime = (value: unknown) => isText(value) && !Number.isNaN(Date.parse(value as string));

function isAlert(value: WeatherAlert): boolean {
  return (
    [value.id, value.event, value.area, value.sender].every(isText) &&
    [value.sentAt, value.startsAt, value.endsAt].every(isTime) &&
    [value.description, value.instruction].every((text) => text === null || isText(text)) &&
    severities.includes(value.severity)
  );
}

/** One bad alert rejects the whole reply. Dropping it could hide a warning. */
function readAlerts(value: unknown): WeatherAlert[] {
  if (!Array.isArray(value) || !value.every(isAlert)) throw new Error('Invalid alerts');
  return value;
}

async function loadSaved(): Promise<void> {
  const db = await database.getDatabase();
  const rows = await db.getAllAsync<{ city: City; content: string; checkedAt: string }>(
    'SELECT city, content, checked_at AS checkedAt FROM local_alerts',
  );
  const saved = rows.map(({ city, content, checkedAt }) => [
    city,
    { alerts: readAlerts(JSON.parse(content)), checkedAt },
  ]);
  update({ checks: { ...Object.fromEntries(saved), ...state.checks } });
}

async function save(city: City, { alerts, checkedAt }: Check): Promise<void> {
  const db = await database.getDatabase();
  await db.runAsync(
    'INSERT OR REPLACE INTO local_alerts (city, content, checked_at) VALUES (?, ?, ?)',
    city,
    JSON.stringify(alerts),
    checkedAt,
  );
}

async function checkCity(city: City): Promise<void> {
  const body = await request(`/alerts?city=${city}`, timeoutMs, (response) => response.json());
  const check = { alerts: readAlerts(body.alerts), checkedAt: new Date().toISOString() };
  update({ checks: { ...state.checks, [city]: check } });
  await save(city, check);
}

async function refresh(): Promise<void> {
  update({ isChecking: hasServer() });
  if (!hasLoaded) {
    hasLoaded = true;
    // Saved alerts are extra. A storage failure must not stop the check.
    await loadSaved().catch(() => {});
  }
  // Both cities are always asked for, so the server does not learn which one the user chose.
  if (hasServer()) await Promise.allSettled(cities.map(checkCity));
  update({ isChecking: false });
}

/** Never rejects. Calls during a check share it. */
export function refreshAlerts(): Promise<void> {
  running ??= refresh().finally(() => {
    running = null;
  });
  return running;
}

export interface AlertSummary {
  /** Most severe first. Those that have ended are left out. */
  alerts: WeatherAlert[];
  /** False when any chosen city could not be checked recently. */
  isCurrent: boolean;
  isChecking: boolean;
  /** The oldest check of the chosen cities. Undefined if one was never checked. */
  checkedAt: string | undefined;
}

function summarize({ checks, isChecking, now }: AlertsState, city: City | undefined): AlertSummary {
  const chosen = (city ? [city] : cities).map((name) => checks[name]);
  const alerts = new Map(
    chosen
      .flatMap((check) => check?.alerts ?? [])
      .filter(({ endsAt }) => Date.parse(endsAt) > now)
      .map((alert) => [alert.id, alert]),
  );
  const times = chosen.map((check) => check?.checkedAt);
  const checkedAt = times.includes(undefined) ? undefined : times.sort()[0];
  const age = checkedAt ? now - Date.parse(checkedAt) : Infinity;
  return {
    alerts: [...alerts.values()].sort(
      (a, b) => severities.indexOf(a.severity) - severities.indexOf(b.severity),
    ),
    isCurrent: age >= 0 && age < currentMs,
    isChecking,
    checkedAt,
  };
}

/** Alerts for one city, or both. Checks for new ones while the screen is open. */
export function useAlerts(city?: City): AlertSummary {
  const current = useSyncExternalStore(subscribe, () => state);
  useFocusEffect(
    useCallback(() => {
      void refreshAlerts();
      const timer = setInterval(() => void refreshAlerts(), refreshMs);
      const app = AppState.addEventListener('change', (status) => {
        if (status === 'active') void refreshAlerts();
      });
      return () => {
        clearInterval(timer);
        app.remove();
      };
    }, []),
  );
  return summarize(current, city);
}

/** Local time in Raleigh–Durham, wherever the phone is. */
export function formatTime(time: string): string {
  return new Date(time).toLocaleString('en-US', {
    timeZone: 'America/New_York',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function statusText({ alerts, isCurrent, isChecking, checkedAt }: AlertSummary): string {
  if (isCurrent && checkedAt) {
    const time = formatTime(checkedAt);
    return alerts.length > 0
      ? `Checked ${time}. Confirm with official sources.`
      : `No active weather alerts as of ${time}. Confirm with official sources.`;
  }
  if (isChecking) return 'Checking for weather alerts…';
  return checkedAt
    ? `Could not check for new alerts. Saved information from ${formatTime(checkedAt)} may be out of date.`
    : 'Could not check for all weather alerts. Use official sources.';
}

/** The service breaks lines at a fixed width. Joins them, but keeps paragraphs and lists. */
export const joinLines = (text: string) => text.trim().replace(/([^\n])\n(?=[^\n\s*•-])/g, '$1 ');
