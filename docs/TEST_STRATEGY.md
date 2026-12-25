# Test Strategy

> Status: **draft.** TDD is mandatory: tests first, see them fail for the intended reason, then implement.

## Tools

| Level | Tool |
|---|---|
| Mobile unit | Jest with Jest Expo |
| UI components | React Native Testing Library |
| Backend unit + API integration | Vitest (Fastify `inject`, mocked external APIs) |
| Firestore | Firebase Emulator Suite |
| Mobile end-to-end | Maestro |
| Static analysis | TypeScript (`tsc --noEmit`) |
| Code quality | ESLint |
| CI | GitHub Actions |
| Docs | `scripts/check-docs.sh` |

No duplicate tools. External services are always mocked; normal test runs consume no Claude or Tavily credits.

## TDD cycle per workflow

1. Issue lists acceptance tests.
2. Branch `feature/<issue>-<name>` from latest `main`.
3. Write tests; run; record the failing output (RED).
4. Smallest implementation; run; record passing output (GREEN).
5. Refactor with tests green.
6. Run typecheck, lint, unit, integration and relevant e2e.
7. PR includes RED and GREEN evidence. Human review before merge.

Rules: test behaviour, not implementation details; include negative, failure and boundary cases; add a regression test for every defect; never skip or weaken a failing test to pass a PR.

## Coverage by area

**Mobile unit:** scenario matching; emergency state transitions; voice permission fallback; transcript editing; briefing card generation and unknown fields; resource filters; SQLite repositories; offline status; knowledge version comparison; kit progress; Practice Mode scoring.

**Backend unit:** request validation; Claude structured-output parsing; invalid AI output rejection; safety rule matching; playbook lookup; exact-hostname domain validation; redirect validation; content change detection; source metadata validation; publishing rules; admin authorization; rate and size limits.

**Integration (mocked externals):** interpretation request; playbook retrieval; invalid Claude responses; Tavily returning unapproved sources; Tavily extraction failure; missing source references; Firestore read/write failures; release creation; mobile sync; interrupted sync; atomic update; previous version preserved.

**Maestro e2e:** first launch; open Get Help Now; select category; type description; review guidance; generate and review briefing card; play help sound; open nearby resources; complete kit checklist; complete a practice scenario; saved instructions with network off; sync a new knowledge version.

## Critical failure tests

| Failure | Expected |
|---|---|
| No internet | Approved offline instructions load |
| Claude unavailable | Scenario selection + local playbook |
| Tavily unavailable | Existing approved knowledge preserved |
| Cloud Run unavailable | App continues offline |
| Invalid AI response | Rejected; safe fallback |
| Unapproved source | Rejected |
| Missing source evidence | Instruction not published |
| Unknown emergency | No invented guidance |
| Incorrect transcript | User can correct |
| Speech recognition unavailable | Text and category input offered |
| GPS permission denied | Manual location |
| Map tiles unavailable | Saved resource list |
| Invalid knowledge release | Previous valid release kept |
| Device restart | SQLite data preserved |
| Audio playback failure | App says the sound could not be played |

## Safety tests

Each criterion in [SAFETY_AND_PRIVACY.md](SAFETY_AND_PRIVACY.md#safety-acceptance-criteria) maps to at least one deterministic test. Safety rules aim for complete branch and boundary coverage. Fixtures include typos, hidden danger signs in calm sentences, vague symptoms and adversarial text (the prototype's `tests/questions.json` is the seed set, adapted to Raleigh/Durham).

No fabricated accuracy, safety or performance metrics are reported — only results of tests actually run.
