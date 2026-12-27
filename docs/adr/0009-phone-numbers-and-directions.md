# 0009 — Phone numbers are text, directions use the phone's maps app

**Status:** Accepted (2026-12-27)

**Context.** The design has "Call location" and "Open directions" buttons. The safety rules forbid dialer integration, and the project uses no paid maps ([ADR 0005](0005-open-decisions.md), items 1 and 2).

**Decision.** The owner decided that phone numbers are shown as text that can be selected and copied, never as links, and that "Call location" is left out. "Open directions" hands the address to the maps app on the phone: Apple Maps on iPhone, the user's own choice on Android.

**Consequences.** The no-dialer rule stays as written. Directions need no key and cost nothing. The maps app receives the address of the place, not the user's data from this app. The address stays on the screen when no maps app opens.
