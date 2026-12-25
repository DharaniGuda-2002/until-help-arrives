# Product Brief — Until Help Arrives

> Status: **draft, not implemented.** This brief describes the planned product.

## One line

When something goes wrong at home in Durham or Raleigh, Until Help Arrives helps you understand what to do, shows official emergency guidance, prepares information you can tell emergency responders, and finds nearby help.

## Positioning

A location-aware emergency preparedness and response companion for people living in the Raleigh–Durham Triangle, North Carolina. Initial jurisdictions: **Raleigh (Wake County)** and **Durham (Durham County)**.

It is an offline-first companion, not an AI chatbot. Normal emergency guidance comes from approved, human-reviewed playbooks grounded in government or recognized organizational sources.

## Users and goals

People at home in Raleigh or Durham who want to:

1. Prepare for common emergencies.
2. Understand what to do when an emergency happens.
3. Find nearby assistance.
4. Access essential information without internet.
5. Navigate recovery after an emergency.

## Hard boundaries

See [SAFETY_AND_PRIVACY.md](SAFETY_AND_PRIVACY.md) for the full list. In short: the app does not call 911, dispatch responders, or contact emergency services; it tells the user to contact 911 themselves and helps them prepare what to say.

## Navigation

Three primary items — **Home**, **Prepare**, **Map** — plus a prominent **GET HELP NOW** action available from every screen. Recovery and Practice Mode are reached from Home and Prepare, not from extra tabs.

## Feature scope

| Area | Summary | Milestone |
|---|---|---|
| Home | Branding, Raleigh/Durham selector, GET HELP NOW, Prepare/Map shortcuts, local alerts, recovery link, offline knowledge status | Initial |
| Get Help Now | Voice, text or category input into one emergency workflow; deterministic safety rules; approved playbook steps with sources | Initial |
| Voice | Push-to-talk, editable transcript, read-aloud guidance, text/category fallback | Initial |
| Play Help Sound | Manually activated, offline, prerecorded "Help! Please come here and call 911!" | Initial |
| Emergency Briefing Card | User-confirmed facts organized for a 911 conversation; unknowns stay unknown | Initial |
| Map and nearby help | Verified shelters, hospitals, urgent care, cooling centers, food/water, community help; saved list works offline | Initial |
| Local information | NWS alerts and official local notices, with source and timestamp | Initial |
| Prepare | Readiness profile, Emergency Kit Builder, Family Emergency Plan | Initial |
| Practice Mode | Simulated scenarios with feedback from approved playbooks, clearly labelled as practice | Initial |
| Recovery | Post-emergency checklists and official resources | Initial |
| Family Safety Check-in | Share a status with chosen trusted contacts | **Backlog** |

## Initial emergency playbooks

1. Kitchen fire.
2. Extreme heat / possible heat emergency.
3. Storm and power outage.
4. Possible carbon monoxide exposure, including generator-related situations.

Severe storm and flooding are registered scenario IDs whose guidance initially comes through weather and local information; dedicated playbooks are added only after review. See [ADR 0004](adr/0004-scenario-ids-vs-initial-playbooks.md).

Unsupported or ambiguous situations receive a safe fallback, never invented advice.

## Design principles

Mobile-first, minimal, large touch targets, simple language, accessible contrast, one-handed use, clear source attribution and last-updated dates. Not a control-room dashboard; no decorative chat interfaces. Screens are not designed yet.

## Origin

Grows out of the hackathon prototype [tavily-hackathon-starter](https://github.com/DharaniGuda-2002/tavily-hackathon-starter). What is reused is listed in [TECH_DECISIONS.md](TECH_DECISIONS.md#prototype-reuse).

## Related documents

[HLD](HLD.md) · [LLD](LLD.md) · [Workflows](WORKFLOWS.md) · [Safety and privacy](SAFETY_AND_PRIVACY.md) · [Test strategy](TEST_STRATEGY.md)
