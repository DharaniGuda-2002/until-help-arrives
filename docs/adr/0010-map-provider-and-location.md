# 0010 — OpenFreeMap tiles, location read once

**Status:** Accepted (2026-12-27)

**Context.** The project uses no paid maps ([TECH_DECISIONS.md](../TECH_DECISIONS.md)). Item 7 of [ADR 0005](0005-open-decisions.md) asked whether map tiles may be saved for offline use.

**Decision.**

- The map uses MapLibre with OpenFreeMap's public "Liberty" style. It needs no key and no account. The map library adds the required credits.
- The app does not download map areas for offline use. OpenFreeMap's terms allow downloads that the user starts, but the saved lists already work offline.
- The phone's location is read once, after a tap, and kept in memory only. It sorts the lists and marks the user on the map. The map never moves to it, because the map tiles requested would show OpenFreeMap roughly where the user is.

**Consequences.** OpenFreeMap comes with no uptime promise and may stop at any time, so the map is an extra and the lists never depend on it. The map service sees the phone's internet address and which area is viewed. The map library needs a development build, so Expo Go shows the lists only. The map keeps its light style in dark mode until a dark style is confirmed.

OpenFreeMap's website could not be opened from the development environment. Its terms and privacy policy were checked through search results only, so the owner should read [the terms](https://openfreemap.org/tos/) and [the privacy policy](https://openfreemap.org/privacy/) before release.
