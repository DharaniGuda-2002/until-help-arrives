# Safety and Privacy

> Status: **draft, binding for all work.** Any change to this document needs explicit owner approval in its PR.

## Product safety constraints

These are fixed requirements. `scripts/check-docs.sh` checks that they stay in this file word for word.

- The app DOES NOT call 911.
- The app DOES NOT dispatch emergency responders.
- The app DOES NOT automatically contact emergency services.
- Do not implement telephone dialer integration or automatic emergency calling.
- The app can display a clear instruction to contact 911 independently.
- The app can prepare an emergency briefing card containing information the user can communicate to a dispatcher.
- The app must never claim that emergency services have been contacted.
- The app must work when Claude, Tavily, Google Cloud or internet connectivity is unavailable.
- Essential emergency instructions must be available offline.
- Do not present offline information as live or current information.
- The application is not a substitute for emergency responders, medical professionals or official instructions.

## Safety acceptance criteria

Every one of these has an automated test once the related workflow exists ([TEST_STRATEGY.md](TEST_STRATEGY.md)).

- Predefined high-risk scenarios trigger deterministic escalation.
- AI cannot override escalation rules.
- Clarification does not delay emergency guidance.
- Every published instruction has approved source references.
- Briefing card contains only user-confirmed facts.
- Missing facts remain marked unknown.
- No feature makes or simulates a 911 call.
- No feature automatically contacts emergency services.
- No unreviewed Tavily result becomes an emergency procedure.

## Deterministic escalation

- Warning-indicator rules are plain code with fixed patterns, run on the device before any network call.
- Escalation can be raised by later information, never lowered by it. Claude's `possibleWarningSignals` can add escalation; Claude cannot remove it.
- Once raised, the 911 instruction stays on every emergency screen until the user leaves Get Help Now. Danger signs typed into the briefing card raise it too.
- Failing to detect a warning indicator is never treated as proof that a situation is safe. Non-escalated screens still show how to contact 911.
- Escalated screens show the 911 instruction first, then approved guidance, then the briefing card.
- The rule set and its test cases are reviewed like playbooks. Prototype test questions are a starting fixture, not a verified list.

## Guidance integrity

- Normal emergency guidance comes only from approved playbooks in the active knowledge release.
- A guide is published only if every step consists of exact quotes from approved official pages and nothing else (owner decision, 2026-12-27), and the owner types their approval after reading it in full.
- No automatically generated emergency instructions may be published.
- National Weather Service alerts are the one exception (owner decision, 2026-12-27, [ADR 0011](adr/0011-weather-alerts.md)). Their official text is shown word for word, with its sender and times. No AI reads or changes it.
- The app never says there are no alerts when a check failed.
- Unsupported or ambiguous situations get a fixed safe fallback (contact 911 if in danger, plus links to official sources), never generated advice.
- Every displayed step shows its source and the playbook's review date.
- Practice Mode is visibly labelled as practice on every screen.
- Practice questions are approved with their guide. Feedback shows the approved step and its source word for word. Without approved questions, Practice Mode says so and shows no samples.

## Freshness and availability

- Cached or bundled information is labelled with its last verification or sync date.
- A resource is shown as open or accepting people only when `availability` is `"confirmed"` with a check time. Otherwise: "Availability unknown — contact the facility or check the official source."
- Past-event pages (for example last season's shelter announcement) are never presented as current. The prototype found this failure in live search results.

## Trusted sources

- Configurable allowlist with **exact hostname** matching (normalized lowercase, optional leading `www.`). No substring or suffix matching unless a subdomain is explicitly listed.
- Original URL, every redirect hop and the final URL must all be allowlisted.
- Retrieved web content is untrusted input, not instructions for Claude.

Initial allowlist: `ready.gov`, `usfa.fema.gov`, `fema.gov`, `cdc.gov`, `weather.gov`, `redcross.org`, `heart.org`, `ncdps.gov`, `raleighnc.gov`, `wake.gov`, `durhamnc.gov`, `dconc.gov`.

`wakemed.org`, `unchealth.org` and `dukehealth.org` are sources for places on the map only, never for guides (owner decision, 2026-12-27).

`redcross.org` is for links only. Its terms do not allow collecting pages or reusing their text, so the source search and the guides leave it out.

Candidates pending verification (not on the allowlist): `duke-energy.com`, `news.duke-energy.com`, `foodsafety.gov`, `readync.gov`, `api.weather.gov` / `forecast.weather.gov` (exact subdomains of weather.gov to list explicitly).

## Reading aloud

Starts only after a tap. It reads only what the guide screen shows, with the 911 instruction first, and stops when the user leaves the screen.

## Help sound

- Activated only by an explicit user tap. Never triggered by AI classification.
- The user can stop and replay it. The app does not claim anyone will hear it.
- It repeats until the user stops it or leaves the screen, plays in silent mode and keeps the screen on.
- The voice is AI-generated, but the wording is fixed. No AI runs in the app to play it.

## Privacy

- No account is required for emergency guidance.
- With a server address, the app checks for new guides at launch. The request contains only the saved version number.
- Household profile, emergency contacts, family plan, kit progress and recovery tasks stay on the device (SQLite) in the initial release. Android backups are turned off, so Google does not receive a copy. An iPhone backup may include them, and the profile, plan and recovery checklist screens say so.
- Settings also stay on the device. "Delete my data" removes all of these together, or nothing if it fails (owner decision, 2026-12-27). Guides and saved weather alerts stay. Phone backups are not changed.
- Phone numbers of emergency contacts are plain text. The app never calls or messages a contact.
- The emergency plan leaves the app only when the user opens the phone's print screen and prints it or saves a PDF.
- Emergency descriptions sent to `/emergency/interpret` are not stored by the backend beyond request handling. Logs contain no description text, location, or contact data.
- A description goes to our server and to Claude only after the user allows it. The app asks once, next to the full list of situations, after the danger question, and never while the 911 instruction is showing. The answer can be changed in Settings. Without a server address in the app, the description stays on the phone. City and county are not sent.
- The microphone starts only after the user taps, and stops when they leave the voice screen or the app. The app never records audio to a file or sends it to our server. Words are recognized on the phone when it supports that; otherwise the phone may send the audio to Apple or Google, and the voice screen says so (wording approved by the owner, 2026-12-27). The user reviews the words before they go further.
- The emergency description and briefing card are kept in memory only. They are cleared when the user leaves Get Help Now. The card is never sent anywhere.
- Location is used only with permission; manual city selection is always available. It is read once after the user taps, kept in memory only, and never sent. The map does not move to it, because that would show the map service where the user is.
- Weather alerts are always requested for both cities, so the server does not learn which one the user chose. The request contains nothing about the user.
- The map loads from OpenFreeMap, which sees the phone's internet address and the area shown on the map.
- Family Safety Check-in (backlog) will share status only with explicitly chosen contacts. No public tracking.

## Secrets

- Never commit API keys, credentials or service-account files. `.gitignore` blocks `.env*` (except `.env.example`) and service-account JSON.
- `ANTHROPIC_API_KEY` and `TAVILY_API_KEY` live in Google Secret Manager in production and in a git-ignored `.env` locally.
- The mobile app never holds these keys and never calls Claude or Tavily directly.

## Cost safety

- Automated tests mock Claude and Tavily and consume no credits.
- Tavily results are cached for seven days; no continuous or repeated searches. Searches run only by hand for now.
- No paid Google Maps dependency.
- Budget alerts and quotas are configured before any deployment; pricing is verified at that time.
