# 0003 — Safety rules run on the device

**Status:** Accepted (2026-12-19)

**Context.** The specification lists `safety.service.ts` in the backend. Escalation must not wait on a network call and must work offline.

**Decision.** Add `mobile/src/modules/emergency/safety.rules.ts`. The same rule set also runs in the backend `safety.service.ts`. Both are tested against one shared fixture set.

**Consequences.** Two copies of the rules must stay in step; shared fixtures and CI catch drift. Extracting a shared package can be considered later if drift becomes a problem.
