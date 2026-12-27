# 0011 — Weather alerts are shown word for word

**Status:** Accepted (2026-12-27)

**Context.** National Weather Service alerts contain their own safety instructions. They arrive live, so the owner cannot review them first, but the safety rules allow only reviewed instructions. Item 8 of [ADR 0005](0005-open-decisions.md) also left the area codes open.

**Decision.**

- The owner decided that official alert text, including its instructions, is shown word for word and labelled with its sender and times. Only line breaks change. This is the one exception to the review rule. No AI reads, sorts or changes an alert.
- The owner decided that the Raleigh or Durham choice is on the alerts screen, not on Home. Home covers both cities.
- The server asks for the counties: Wake (`NCC183`) and Durham (`NCC063`). The weather service's guide says that a county code also returns alerts for the county's forecast zone.
- The app never says that there are no alerts unless both checks worked in the last ten minutes. A failed or unreadable reply counts as a failed check.

**Consequences.** People see official advice at once. The server depends on a free public service without an uptime promise, so saved alerts are kept on the phone, labelled with the time of the last check.

The weather service could not be reached from the development environment. The codes match the counties' federal numbers (37183 and 37063), but check both against the live service before release: a wrong code could show no alerts without an error. City and county notices have no feed, so the screen links to their websites.
