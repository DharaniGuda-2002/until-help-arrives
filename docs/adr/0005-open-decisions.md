# 0005 — Open decisions

**Status:** Open. Each item is resolved in its own ADR when its workflow starts.

| # | Question | Default until decided | Needed by |
|---|---|---|---|
| 1 | May resource phone numbers be tappable links, given "no dialer integration"? | Decided: plain, selectable text only ([ADR 0009](0009-phone-numbers-and-directions.md)) | Done |
| 2 | How does "Directions" work without Google Maps? | Decided: the phone's own maps app ([ADR 0009](0009-phone-numbers-and-directions.md)) | Done |
| 3 | Admin authentication for human reviewers | No admin routes yet: the owner reviews on their computer ([ADR 0008](0008-review-on-the-owners-computer.md)). Once deployed, they reject all requests by default; Scheduler uses OIDC identity token | Deployment |
| 4 | Who reviews and approves playbooks and safety rules | Repository owner | First playbook |
| 5 | Repository licence | None (all rights reserved) | Before outside contributions |
| 6 | Runtime validation library | Decided: Zod in the backend ([ADR 0006](0006-zod-validation.md)) | Done |
| 7 | OpenFreeMap terms for offline tile caching | Decided: no map areas are downloaded ([ADR 0010](0010-map-provider-and-location.md)) | Done |
| 8 | NWS zones / county codes for Raleigh and Durham | Decided: county codes, still to be checked against the live service ([ADR 0011](0011-weather-alerts.md)) | Before release |
| 9 | Help-sound recording (voice, language, licence) | Decided: AI-generated English voice ([ADR 0007](0007-help-sound-voice.md)) | Done |
