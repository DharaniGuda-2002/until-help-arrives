# 0006 — Zod for backend validation

**Status:** Accepted (2026-12-26)

**Context.** The backend must validate requests and Claude's output at runtime ([ADR 0005](0005-open-decisions.md), item 6).

**Decision.** Use Zod in `backend/`. The Claude SDK accepts Zod schemas for structured output, so one schema both constrains and validates the reply.

**Consequences.** The mobile app keeps its own small validator for bundled releases and does not need Zod.
