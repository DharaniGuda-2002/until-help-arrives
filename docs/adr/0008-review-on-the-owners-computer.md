# 0008 — Guides are reviewed on the owner's computer first

**Status:** Accepted (2026-12-27)

**Context.** The plan has an online admin API with sign-in and Firestore ([ADR 0005](0005-open-decisions.md), item 3). Nothing is deployed, and the repository owner is the only reviewer.

**Decision.** The owner reviews pages and publishes guides with `npm run review` in `backend/`. Decisions are kept in a local file. Publishing updates `mobile/assets/playbooks/release.json`, and a pull request that the owner merges brings it into the app.

**Consequences.** Review needs no sign-in, cloud account or running cost, and there is no admin route to protect. The merged pull request is the shared record of each publication. Page decisions exist only on that computer. New guides reach phones when the backend is deployed with the merged file, or with an app update. The admin API, reviewer sign-in and Firestore are still planned for deployment, and will use the same rules in `review.service.ts`.
