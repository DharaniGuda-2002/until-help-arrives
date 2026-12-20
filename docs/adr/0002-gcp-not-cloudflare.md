# 0002 — Google Cloud configuration, no Wrangler folder

**Status:** Accepted (2026-12-19)

**Context.** The specification's backend layout lists a `wrangler-free-gcp-config/` folder, but also says to use Google Cloud configuration and not to create irrelevant folders.

**Decision.** No Wrangler or Cloudflare files. Cloud Run configuration (Dockerfile, service settings) lives in `backend/`; Firestore emulator configuration in `firebase.json` at the root.

**Consequences.** One cloud provider. Deployment files are added in the development foundation issue.
