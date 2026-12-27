# Screen-to-route mapping

> Status: **approved by the repository owner on 2026-12-25.** Design source: [screen-manifest.json](screen-manifest.json).

Home, Prepare and Map are tabs. Emergency descriptions stay in app state and are never put in a URL.

| # | Screen | Node | Route |
|---|---|---|---|
| 01 | Home | 8:4 | `/` (tab) |
| 02 | Get Help Now | 8:48 | `/emergency` |
| 03 | Choose a situation | 8:90 | `/emergency/category` |
| 04 | Describe by text | 8:137 | `/emergency/describe` |
| 05 | Voice helper | 8:157 | `/emergency/voice` |
| 06 | Review transcript | 8:180 | `/emergency/transcript` |
| 07 | Kitchen fire guide | 8:200 | `/emergency/guide/kitchen_fire` |
| 08 | Possible CO guide | 8:227 | `/emergency/guide/carbon_monoxide` |
| 09 | Storm and outage (chooser) | 8:252 | `/emergency/storm-outage` |
| 10 | Emergency briefing card | 8:284 | `/emergency/briefing` |
| 11 | Nearby help map | 8:317 | `/map` (tab) |
| 12 | Resource details | 8:367 | `/map/[resourceId]` |
| 13 | Prepare dashboard | 8:403 | `/prepare` (tab) |
| 14 | Household profile | 8:454 | `/prepare/profile` |
| 15 | Emergency plan | 8:490 | `/prepare/plan` |
| 16 | Emergency kit checklist | 8:527 | `/prepare/kit` |
| 17 | Practice mode | 8:575 | `/prepare/practice` |
| 18 | Practice question | 8:616 | `/prepare/practice/[scenarioId]` |
| 19 | Practice feedback | 8:647 | `/prepare/practice/[scenarioId]` |
| 20 | Recovery home | 8:674 | `/recovery` |
| 21 | Temporary housing support | 8:714 | `/recovery/accommodation` (the other needs use the same layout at `/recovery/[need]`) |
| 22 | Family safety check-in | 8:745 | None: backlog |
| 23 | Play help sound | 8:777 | `/emergency/help-sound` |
| 24 | Settings and offline content | 8:795 | `/settings` |

## Agreed differences from the design

- Describe by text: a yes/no danger question is added when no danger sign is found (owner decision, 2026-12-26). The location field is left out until the map uses it.
- Sending descriptions: the design has no permission question. It is a card above the list of situations, with "Allow" and "Don't allow" (owner decision, 2026-12-27).
- Voice: the privacy notice says that audio may go to Apple or Google. The transcript is one editable field instead of a quote plus an empty field. The review screen repeats the privacy notice and shows the 911 notice at the top, in place of the reminder at the bottom.
- Guide: a "Read aloud" button is added under the 911 notice. The product brief requires it, but the design has no control for it.
- Help sound: opens from the bottom of Get Help Now, because the design has no link to it. The "Works offline" card is one line in the message card, and the 911 notice is added at the top.
- Emergency briefing card: the 911 notice stays at the top, and unknown fields are listed by name. The button says "Details are correct" instead of "I’ll show this to 911", which could suggest that the card is sent (owner decision, 2026-12-27). It then gives way to "Reviewed by you".
- Nearby help: each group opens a list at `/map/group/[groupId]`, which has no design. The area field is a choice of Raleigh–Durham, Raleigh or Durham. A "Use my location" button is added under the map, and "Illustrative location view" gives way to a line on where the map comes from. The map keeps its light style in dark mode.
- Weather alerts: `/alerts` has no design. The "Around your area" card on Home opens it, and the guides for severe weather and flooding link to it. The city is chosen there, not on Home (owner decision, 2026-12-27). If the chosen city leaves out alerts, a notice says so.
- Prepare: steps that are not built yet have no row, and a notice names them.
- Household profile: the home area is a choice of Raleigh, Durham, Wake County, Durham County or "Not set". Pets are checkboxes, and "Other / none" is "Other pet", because leaving all of them empty means none. The household size starts as not set. A privacy notice is added.
- Emergency plan: each section opens at `/prepare/plan/[section]` and has its own "Save emergency plan" button, because the design shows no section screens. The printable plan is at `/prepare/plan/print`.
- Recovery: each row on a need opens an official page (owner-approved links, 2026-12-27), so there is no separate "View official resources" button. "Still in danger?" is added because the workflow asks for it. The checklist at `/recovery/checklist` holds only the user's own tasks (owner decision, 2026-12-27).
- Emergency kit: the design says 12 essentials but names six. The other six are radio, whistle, medicines and glasses, documents, hygiene supplies and cash (owner decision, 2026-12-27). Items are in three groups, and a link to Ready.gov is added.
- Resource details: "Call location" is left out, and the address and phone number are text to copy (owner decision, 2026-12-27).
- No dialer: "Call 911" becomes a non-tappable instruction; resource phone numbers are plain text.
- Medical emergency and gas leak show the 911 instruction and the safe fallback.
- The extreme heat guide, safe fallback and clarification screens have no design; build them from existing components.
- Get Help Now appears on every screen outside the emergency flow.
- Practice feedback and the result appear in the question's screen, so Back cannot change an answer that was already given. The result screen has no design. Rows in the list open a scenario directly, so there is no "Start practice" button.
- Every practice screen is labelled as practice. The severe storm scenario is left out until it has an approved playbook.
- Settings: opens from a row on Home, because the design has no link to it. Each row opens its own screen at `/settings/...`, which has no design. The saved city is only the starting choice on the map and alerts screens; Home shows alerts for both cities (owner decisions, 2026-12-27). "Saved playbooks" is "Saved guides". "Privacy and data" has a "Delete my data" button that asks for confirmation. It is not red, so that it is not taken for Get Help Now.
- Guidance text in the design is sample copy, not approved playbook content.
