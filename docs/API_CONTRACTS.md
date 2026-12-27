# API Contracts

> Status: **draft.** Implemented: `health`, `emergency/interpret`, `knowledge/manifest`, `knowledge/updates` and `alerts`. Base path `/api/v1`. JSON only. All request bodies are size-limited and schema-validated; invalid input returns `400` with no echo of the body.

## Public API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/health` | Liveness; returns `{ "status": "ok" }`. No dependency checks that call paid APIs. |
| GET | `/api/v1/knowledge/manifest` | Current published release: `{ version, publishedAt, checksum }`. The checksum is the SHA-256 of the exact `updates` body, in lowercase hex |
| GET | `/api/v1/knowledge/updates?since=<version>` | Full release package if newer than `since`, else `204` |
| GET | `/api/v1/knowledge/playbooks/:id` | One approved playbook. Not built: the app downloads the whole release |
| POST | `/api/v1/emergency/interpret` | `EmergencyInput` → `EmergencyInterpretation` (Claude, validated) |
| GET | `/api/v1/resources?city=<raleigh\|durham>&category=<c>` | Verified resources. Not built: places are part of the knowledge release |
| GET | `/api/v1/alerts?city=<raleigh\|durham>` | `{ alerts: WeatherAlert[] }`: active National Weather Service alerts for the city's county, most severe first. Kept for one minute. City notices have no feed yet |

Public endpoints are rate-limited.

## Admin API (protected)

| Method | Endpoint |
|---|---|
| POST | `/api/v1/admin/knowledge/refresh` |
| GET | `/api/v1/admin/candidates` |
| POST | `/api/v1/admin/candidates/:id/approve` |
| POST | `/api/v1/admin/candidates/:id/reject` |
| POST | `/api/v1/admin/knowledge/publish` |

- Every admin route rejects unauthenticated requests (`401`) and unauthorized ones (`403`). Tests cover each route.
- Cloud Scheduler calls `refresh` with an authenticated service-to-service identity token.
- Not built yet. Until deployment, the owner reviews on their computer ([ADR 0008](adr/0008-review-on-the-owners-computer.md)).
- The admin auth mechanism for human reviewers is an open decision ([ADR 0005](adr/0005-open-decisions.md)).

## Types

```ts
export type ScenarioId =
  | "kitchen_fire"
  | "extreme_heat"
  | "power_outage"
  | "carbon_monoxide"
  | "severe_storm"
  | "flooding";

export interface EmergencyInput {
  description: string;
  inputMethod: "voice" | "text" | "category";
  city?: string;
  county?: string;
}

export interface EmergencyInterpretation {
  candidateScenarios: ScenarioId[];
  reportedFacts: string[];
  possibleWarningSignals: string[];
  missingInformation: ("location" | "people_affected" | "symptoms_or_hazards" | "actions_taken")[];
  requiresClarification: boolean;
}

export interface PlaybookStep {
  id: string;
  order: number;
  instruction: string;
  sourceIds: string[];
}

export interface PracticeQuestion {
  id: string;
  situation: string;
  question: string;
  options: { title: string; description: string }[]; // 2 to 4
  answer: number; // the option that matches the guide, starting at 1
  stepId: string; // the step or avoid item shown as feedback
}

export interface EmergencyPlaybook {
  scenarioId: ScenarioId;
  title: string;
  version: number;
  reviewedAt: string;
  steps: PlaybookStep[];
  avoid: PlaybookStep[]; // sourced like steps
  practice: PracticeQuestion[]; // approved with the guide
  sourceIds: string[];
}

export interface EmergencyResource {
  id: string;
  name: string;
  category: "hospital" | "urgent_care" | "shelter" | "cooling_center" | "food_water" | "community";
  city: "raleigh" | "durham";
  address: string;
  latitude: number;
  longitude: number;
  phone?: string;
  sourceUrl: string;
  verifiedAt: string;
}
```

```ts
export interface WeatherAlert {
  id: string;
  event: string;
  severity: "Extreme" | "Severe" | "Moderate" | "Minor" | "Unknown";
  area: string;
  sender: string;
  sentAt: string;
  startsAt: string;
  endsAt: string;
  description: string | null; // official text, word for word
  instruction: string | null; // official text, word for word
}
```

### Planned additions (to confirm in their workflow PRs)

- `EmergencyResource` has no availability, because saved data cannot show that a place is open. Live availability would need its own field with a check time.
- The briefing card is not part of the API. It lives only on the phone, as text fields: `location`, `whatHappened`, `peopleAffected`, `symptomsOrHazards`, `actionsTaken`. An empty field counts as unknown. The user reviews the whole card at once, and any change needs a new review.

### Validation rules

- Claude output is parsed against the `EmergencyInterpretation` schema; any mismatch, unknown `ScenarioId` or extra field is rejected and the client uses its local result.
- `reportedFacts` and `possibleWarningSignals` hold only exact quotes of the description. Facts that are not quotes are dropped. A warning that is not a quote is replaced with the whole description, so the warning is kept.
- Errors are `{ "error": "<code>" }`: `400 invalid_request`, `413 request_too_large`, `429 too_many_requests`, `503 interpretation_unavailable`, `503 alerts_unavailable`. On any error the app uses its local result.
- `/emergency/interpret` never returns instruction text. Instructions come only from playbooks.
- Timestamps are ISO 8601 UTC.

## Related

[Database design](DATABASE_DESIGN.md) · [AI design](AI_DESIGN.md)
