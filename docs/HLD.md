# High-Level Design

> Status: **draft, not implemented.**

## System overview

```mermaid
flowchart TB
    subgraph MOBILE["React Native / Expo Mobile App"]
        UI["Home / Prepare / Emergency / Map / Recovery"]
        EM["Emergency Manager"]
        VO["Voice Manager"]
        OFF["Offline Manager"]
        MAP["Map Manager"]
        DB[("Expo SQLite")]

        UI --> EM
        UI --> VO
        UI --> MAP
        EM --> OFF
        OFF <--> DB
        MAP --> DB
    end

    subgraph CLOUD["Google Cloud"]
        RUN["Cloud Run - TypeScript / Fastify"]
        FS[("Firestore")]
        SCH["Cloud Scheduler"]
        SEC["Secret Manager"]
        LOG["Cloud Logging"]

        RUN --> FS
        RUN --> SEC
        RUN --> LOG
        SCH --> RUN
    end

    subgraph AI["External APIs"]
        CLAUDE["Claude API"]
        TAVILY["Tavily Search / Extract"]
    end

    subgraph OFFICIAL["Trusted Information"]
        GOV["Government Websites"]
        NWS["National Weather Service"]
        LOCAL["Local Utilities and Organizations"]
    end

    UI <-->|HTTPS| RUN
    RUN <--> CLAUDE
    RUN <--> TAVILY
    TAVILY --> GOV
    TAVILY --> LOCAL
    RUN --> NWS
```

## Components

| Component | Responsibility |
|---|---|
| Mobile app | All screens; offline playbooks, briefing card, help sound, saved resources and household data in SQLite |
| Emergency Manager | Runs the on-device emergency workflow: local safety rules, scenario matching, playbook lookup; calls the backend only to improve interpretation |
| Voice Manager | Speech-to-text, transcript correction, text-to-speech, help-sound playback |
| Offline Manager | Knowledge sync, release validation, atomic SQLite updates, freshness labels |
| Map Manager | Location permission, manual city choice, resource markers and list |
| Cloud Run backend | One Fastify service: public API, admin API, Claude and Tavily calls, NWS proxy |
| Firestore | Trusted sources, source documents, playbooks, resources, releases, update candidates |
| Cloud Scheduler | Authenticated trigger for knowledge refresh |
| Secret Manager | `ANTHROPIC_API_KEY`, `TAVILY_API_KEY` |

## Architecture principles

- One Cloud Run backend, one Firestore database, one mobile SQLite database.
- No microservices, vector database or agent framework initially.
- All API keys stay on the backend. The mobile app never calls Claude or Tavily.
- Essential guidance is bundled with the app and works with no network and no first-time sync.
- Backend, Claude, Tavily or network failure never blocks offline guidance.
- Safety escalation is deterministic and runs on the device before any network call.
- Emergency instructions are published only after human review.

## Trust boundaries

```mermaid
flowchart LR
    U["User input"] -->|untrusted| APP["Mobile app"]
    APP -->|validated request| API["Backend API"]
    API -->|untrusted output, schema-validated| C["Claude"]
    API -->|untrusted web content| T["Tavily"]
    ADMIN["Human reviewer"] -->|authorized| API
    API -->|approved release only| APP
```

Web content and model output are data, never instructions. See [SAFETY_AND_PRIVACY.md](SAFETY_AND_PRIVACY.md) and [AI_DESIGN.md](AI_DESIGN.md).

## Deployment (planned)

- Steps: [DEPLOYMENT.md](DEPLOYMENT.md). Google's own request logs are turned off, because they hold IP addresses.
- Backend container on Cloud Run; secrets from Secret Manager; logs to Cloud Logging.
- Budget alerts and quotas configured before first deployment. Free-tier allowances and API pricing must be verified at that time; none are assumed here.
- Nothing is deployed publicly without owner approval.

## Related

[LLD](LLD.md) · [Offline design](OFFLINE_DESIGN.md) · [API contracts](API_CONTRACTS.md) · [Tech decisions](TECH_DECISIONS.md)
