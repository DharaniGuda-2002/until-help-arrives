# Offline Design

> Status: **draft.** Implemented: bundled release, local storage, the guide screen, saved places, downloads of both, and weather alerts. Offline is a primary requirement, not a fallback.

## Available offline

- Emergency playbooks (bundled release, no first-time sync needed).
- Basic emergency contact information.
- Emergency Briefing Card.
- Household emergency plan.
- Saved emergency resources (names, addresses, coordinates, verified phone numbers, verification dates).
- Downloaded map information, only where the provider's licence permits offline caching.
- Prerecorded help audio.
- Practice Mode content.

## Online only

- Current weather alerts.
- Current outage status.
- Current shelter availability.
- Newly discovered official updates.
- Live location-based resource availability.

## Synchronization

```mermaid
flowchart TD
    A["App launches"] --> B["Load local SQLite"]
    B --> C["Display saved information"]
    C --> D{"Internet available?"}
    D -->|No| E["Continue offline"]
    D -->|Yes| F["Request knowledge manifest"]
    F --> G{"Update available?"}
    G -->|No| H["Keep local version"]
    G -->|Yes| I["Download approved package"]
    I --> J["Validate version and checksum"]
    J --> K{"Valid package?"}
    K -->|No| L["Keep previous version"]
    K -->|Yes| M["Atomic SQLite update"]
    M --> N["Mark new version active"]
```

Rules:

- The UI never waits on the network to show guidance.
- A package is accepted only if its version is newer, its checksum matches, its schema validates, and every step references an included source.
- The update is one SQLite transaction; interruption or failure leaves the previous release active.
- `sync_state` records last attempt, last success and active version; Home shows the last successful sync.
- The check runs once per launch. It fails silently and is tried again at the next launch.
- A guide that is already open does not change. The new version shows the next time it is opened.
- The checksum finds damaged downloads. It comes from the same server, so it does not prove who published the release; HTTPS protects the connection.

## Labelling

- Offline or cached screens show "Saved information — last verified <date>". They never show live statuses.
- Resource availability offline is always "Availability unknown".
- Alerts shown from cache are labelled with their fetch time and are not presented as active. Alerts that have ended are left out.
- The app checks for alerts when Home or the alerts screen opens, every five minutes while it stays open, and when the user returns to the app. After ten minutes without a successful check, alerts count as saved, not current.

## Device-dependent features

- Speech recognition may not work offline on every device; text and category input are always available. The app asks for recognition on the phone when the phone supports it for US English. On Android 12 and older it cannot confirm that, so it uses the phone's own service.
- Reading aloud uses the phone's own voice. If it is missing or fails, the screen says so and the text stays visible.
- The map needs internet and the native map library. Without either, the screen says so and the saved lists still work. No map areas are downloaded for offline use ([ADR 0010](adr/0010-map-provider-and-location.md)).
- Location is optional. If it is denied, off or takes longer than 20 seconds, the user can choose Raleigh or Durham.
