# Technology Decisions

> Status: **draft.** Changes to this table need an [ADR](adr/README.md).

## Stack

| Area | Choice | Why |
|---|---|---|
| Mobile | React Native + Expo, TypeScript | One codebase for Android and iOS |
| Navigation | Expo Router | File-based routes, Expo default |
| Local DB | Expo SQLite | Offline storage with transactions |
| Speech-to-text | `expo-speech-recognition` | Push-to-talk input; needs a custom dev build |
| Text-to-speech | `expo-speech` | Read guidance aloud |
| Audio | `expo-audio` | Help sound playback |
| Maps | MapLibre React Native | Open source, no paid Google Maps; needs a custom dev build |
| Map data | OpenStreetMap ecosystem / OpenFreeMap where permitted | Free; offline caching only if terms allow |
| Backend | Node.js + TypeScript + Fastify | Same language as mobile; small and fast |
| Hosting | Google Cloud Run (single service) | Scales to zero; one service, no microservices |
| Database | Firestore | Managed; emulator for tests |
| Scheduling | Cloud Scheduler | Authenticated refresh trigger |
| Secrets | Secret Manager | Keys never in code or app |
| Logging | Cloud Logging | Default for Cloud Run |
| LLM | Claude API | Interpretation and structured extraction |
| Retrieval | Tavily Search / Extract | Discover official content for review |
| Weather | NWS API | Official structured alerts |
| CI | GitHub Actions | Typecheck, lint, tests on every PR |

Expo Go will not support every native module used here; development uses a custom Expo development build.

## Not used (and why)

LangChain/LangGraph, agent frameworks, vector databases, embeddings, extra LLM providers, Cloudflare, microservices, paid Google Maps. Each can be reconsidered only with a demonstrated requirement and an ADR.

## Cost

Free and open-source first. Google Cloud free tier and credits may be used, but allowances and API pricing change and must be verified before deployment; budget alerts and quotas come first. Claude is paid and Tavily credits are limited, so tests use mocks and Tavily results are cached.

## GitHub conventions

- Branches: `feature/<issue>-<name>`, `bugfix/<issue>-<name>`, `test/<issue>-<name>`.
- One principal workflow per PR; PR links its issue (`Closes #N`).
- No direct commits to `main` after repository initialization; no automatic merges.
- Labels: `type:*`, `area:*`, `safety-critical`, `backlog`.

## Prototype reuse

From [tavily-hackathon-starter](https://github.com/DharaniGuda-2002/tavily-hackathon-starter) (Python/FastAPI, static HTML):

| Reused as | Item |
|---|---|
| Design idea | Danger rules run before and independent of Claude |
| Test fixture seed | `tests/questions.json` (adapted to Raleigh/Durham; Orange County cases dropped) |
| Allowlist input | Domain lists in `app/local_search.py` (extras listed as candidates in [SAFETY_AND_PRIVACY](SAFETY_AND_PRIVACY.md#trusted-sources)) |
| Tavily notes | `FINDINGS.md`: URL normalization, stale shelter pages, `.gov` results without dates |
| Wording reference | `PROMPTS.md` |
| Not reused | Python code, static page, Leaflet map, `tel:911` button (conflicts with no-dialer rule), live-search-written steps |

Prototype values marked unconfirmed there (for example NWS zone codes) stay unverified until checked against the NWS API.

## Decision records

See [docs/adr](adr/README.md).
