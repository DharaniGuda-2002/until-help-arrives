# Database Design

> Status: **draft.** Implemented on mobile: `local_playbooks`, `local_sources`, `local_resources`, `local_alerts`, `household_profile`, `kit_progress`, `emergency_plan`, `recovery_tasks`, `practice_results` and `sync_state`. Field lists are starting points; changes are recorded here as workflows land.

## Firestore (backend)

| Collection | Purpose | Key fields |
|---|---|---|
| `trusted_sources` | Approved source registry | `id`, `hostname` (exact), `organization`, `jurisdiction`, `topics[]`, `active`, `addedBy`, `addedAt` |
| `source_documents` | Extracted source metadata and change history | see [Knowledge metadata](#knowledge-metadata) |
| `playbooks` | Approved emergency procedures and versions | `scenarioId`, `version`, `title`, `steps[]`, `avoid[]`, `practice[]`, `sourceIds[]`, `reviewedAt`, `reviewedBy`, `approvalState` |
| `resources` | Verified nearby resources | fields of `EmergencyResource` ([API_CONTRACTS](API_CONTRACTS.md)) |
| `knowledge_releases` | Versioned update manifests | `version`, `createdAt`, `publishedAt`, `publishedBy`, `playbookVersions{}`, `sourceIds[]`, `resourceIds[]`, `checksum`, `status` |
| `update_candidates` | Tavily-discovered changes awaiting review | `id`, `sourceDocumentId`, `previousHash`, `newHash`, `diffSummary` (Claude, advisory), `state` (`pending`/`approved`/`rejected`), `reviewedBy`, `reviewedAt`, `reason` |

Until deployment adds Firestore, `source_documents` and `update_candidates` are kept in a local, git-ignored file (`backend/knowledge/review/store.json`). A page can belong to several topics, so `topic` is a list. `previousHash` and `previousContent` are the last approved version, or null.

Household information and emergency contacts are **not** stored in Firestore; they stay on the device.

### Knowledge metadata

Every `source_documents` entry has: `sourceId`, `url` (official), `organization`, `domain`, `topic`, `jurisdiction`, `publishedAt` (if available), `lastRetrievedAt`, `lastCheckedAt`, `contentHash`, `approvalState`, `playbookIds[]`.

### Rules

- Only the backend service account writes. No client SDK access to Firestore from the mobile app.
- A playbook version is immutable once approved; edits create a new version.
- A release is published only if every step in every included playbook references at least one approved source.

## SQLite (mobile)

| Table | Purpose |
|---|---|
| `local_playbooks` | Playbooks from the active knowledge release |
| `local_sources` | Sources referenced by those playbooks and resources |
| `local_resources` | Verified places from the active knowledge release, as JSON |
| `local_alerts` | The last weather alerts for each city, as JSON, and when they were checked |
| `household_profile` | One row of JSON: optional home city or county, household size, pets, access notes. Removed when the user clears every detail |
| `emergency_plan` | One row of JSON for each section: contacts, meeting places, evacuation notes, pets and dependents (device only). An empty section is removed |
| `recovery_tasks` | The user's own recovery tasks: text and whether it is done (device only) |
| `practice_results` | Which practice scenarios were finished, and when. No answers or scores (device only) |
| `kit_progress` | One row for each checklist item: checked or not, and when it last changed |
| `app_settings` | One row for each setting that is not the default: light or dark, starting city, and whether descriptions may be sent to Claude (device only) |
| `sync_state` | Active release version, checksum, last sync attempt/success |

### Rules

- Versioned migrations run at startup inside a transaction.
- Knowledge tables carry a `release_version` column. A new release is written and verified inside one transaction, then `sync_state.active_version` switches; on any failure the transaction rolls back and the previous release stays active.
- The bundled release in `assets/playbooks/` seeds the tables on first launch, with no network.
- A playbook is stored as validated JSON in one row per scenario. If SQLite cannot be opened, the app reads the bundled release directly.
- User data tables are never touched by knowledge sync.

## Related

[Offline design](OFFLINE_DESIGN.md) · [API contracts](API_CONTRACTS.md)
