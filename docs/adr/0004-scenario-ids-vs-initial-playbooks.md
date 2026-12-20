# 0004 — Six scenario IDs, four initial playbooks

**Status:** Accepted (2026-12-19)

**Context.** `ScenarioId` lists six values; the initial playbooks cover four (kitchen fire, extreme heat, power outage, carbon monoxide).

**Decision.** Keep all six IDs in the registry. `severe_storm` and `flooding` route to the weather/local-information experience plus the safe fallback until a reviewed playbook exists. The registry records, per ID, whether an approved playbook is available.

**Consequences.** Matching can recognize storms and flooding without inventing guidance. Adding a playbook later needs no type change.
