# 0007 — AI-generated voice for the help sound

**Status:** Accepted (2026-12-27)

**Context.** The help sound needs a recording of "Help! Please come here and call 911!" ([ADR 0005](0005-open-decisions.md), item 9).

**Decision.** Use a synthetic English voice, chosen by the repository owner from three samples. It was generated once with the open Kokoro-82M model (voice `af_heart`, Apache 2.0 licence) and is saved as `mobile/assets/audio/help.mp3`.

**Consequences.** The app plays a normal audio file, so it works offline and runs no AI. The wording is fixed and comes from the design. To change the voice, replace the file.
