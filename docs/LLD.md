# Low-Level Design

> Status: **draft, not implemented.** Paths are the planned layout; they are created workflow by workflow.

## Repository layout

```text
mobile/                 Expo app (TypeScript, Expo Router)
backend/                Fastify service for Cloud Run
docs/                   Design documents and ADRs
scripts/                Repository checks
.github/                Issue forms, PR template, CI workflows
firebase.json           Firestore emulator configuration (added with backend foundation)
```

Google Cloud configuration (Dockerfile, Cloud Run service settings) lives in `backend/`. No Cloudflare or Wrangler configuration — see [ADR 0002](adr/0002-gcp-not-cloudflare.md).

## Mobile structure

```text
mobile/
  app/                       Expo Router screens
    index.tsx                Home
    prepare/
    emergency/
    map/
    recovery/
  src/
    components/
    modules/
      emergency/
        emergency.service.ts     Orchestrates the emergency workflow
        scenario.matcher.ts      Category/keyword → ScenarioId (offline)
        safety.rules.ts          Deterministic warning-indicator rules (offline)
        briefing.ts              Briefing card fields and unknown details
        EmergencyProvider.tsx    Escalation, description and card, in memory only
      voice/
        speech.service.ts        Speech to words, live only (expo-speech-recognition)
        reader.service.ts        Reads guidance aloud (expo-speech)
        audio.service.ts         expo-audio help sound
      map/
        map.service.ts
        resource.service.ts
      knowledge/
        playbook.repository.ts
        knowledge.sync.ts
      preparedness/
      recovery/
    database/
      database.ts
      migrations/
      repositories/
    services/
      api.client.ts            Only network client; backend URL from config
    types/
  assets/
    audio/                   Prerecorded help message
    playbooks/               Bundled approved knowledge release
```

`safety.rules.ts` is an addition to the spec layout: escalation must work offline, so the deterministic rules run on the device. The backend runs the same rule set (`shared/safety-fixtures.json` keeps them in step). The signs are listed in [SAFETY_RULES.md](SAFETY_RULES.md).

## Backend structure

```text
backend/
  src/
    index.ts                 Configuration + server start
    app.ts                   Fastify app factory
    routes/
      emergency.routes.ts
      knowledge.routes.ts
      resources.routes.ts
      alerts.routes.ts
      admin.routes.ts
    services/
      claude.service.ts      Claude client behind an interface (mockable)
      tavily.service.ts      Tavily client behind an interface (mockable)
      discovery.service.ts   Trusted pages, change detection, review candidates
      review.service.ts      Page decisions, evidence checks, release building
      knowledge.service.ts
      safety.service.ts
      sync.service.ts
    repositories/
      playbook.repository.ts
      source.repository.ts
      resource.repository.ts
    validators/
      request.validator.ts
    types/
  tests/
  migrations/              Firestore seed / index definitions
```

## Emergency workflow — module interaction

```mermaid
sequenceDiagram
    participant UI as Emergency screen
    participant ES as emergency.service
    participant SR as safety.rules
    participant SM as scenario.matcher
    participant PR as playbook.repository
    participant API as api.client

    UI->>ES: submit(EmergencyInput)
    ES->>SR: evaluate(description)
    SR-->>ES: escalation result
    ES-->>UI: show "contact 911" now if escalated
    ES->>SM: match(input)
    SM-->>ES: local candidate scenarios
    ES->>PR: getPlaybook(scenarioId)
    PR-->>ES: approved playbook (SQLite)
    ES-->>UI: show steps + sources
    opt online and text/voice input
        ES->>API: POST /emergency/interpret
        API-->>ES: validated EmergencyInterpretation or error
        ES->>SR: re-check (escalation can only be raised, never lowered)
        ES-->>UI: refine scenario / clarification / briefing facts
    end
```

Key rules:

- Escalation is shown before any network call and is never removed by a later result.
- The app shows a suggestion next to the full list and never waits for it. A warning in a late reply also reaches a guide that is already open.
- If the backend fails or returns invalid data, the local result stands.
- Playbook text always comes from SQLite (approved release), never from the API response.

## Data contracts

TypeScript interfaces with runtime validation (validator library chosen in the development foundation issue). Full definitions in [API_CONTRACTS.md](API_CONTRACTS.md); storage in [DATABASE_DESIGN.md](DATABASE_DESIGN.md).

## Configuration and secrets

- Mobile: backend base URL via Expo public config. No secrets in the mobile app.
- Backend: environment variables; `.env` locally (git-ignored), Secret Manager in Cloud Run.
- `.env.example` files list variable names only.

## Related

[HLD](HLD.md) · [Workflows](WORKFLOWS.md) · [AI design](AI_DESIGN.md)
