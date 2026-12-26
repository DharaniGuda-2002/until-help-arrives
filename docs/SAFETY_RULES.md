# Safety Rules

> Status: **approved by the repository owner on 2026-12-26.** The danger signs have not been checked by a medical or emergency professional. Changes to them need owner approval.

`mobile/src/modules/emergency/safety.rules.ts` looks for danger signs on the device, with no network or AI ([ADR 0003](adr/0003-on-device-safety-rules.md)). A match shows "Call 911 yourself now." The rules give no other advice.

## Principles

- Lean towards warning. Unsure or negated wording ("I don't think it's a fire") still counts.
- Later information can add danger signs, never remove them.
- No match never means safe. The 911 reminder always stays on screen, and the app must not say or imply that a description sounds fine.

## Situations that always escalate

Kitchen fire, other fire or smoke, possible carbon monoxide, medical emergency, gas leak.

Extreme heat, severe weather, flooding and power outage keep the usual reminder, "In immediate danger? Call 911 yourself."

## Danger signs in a description

| Sign | Examples |
|---|---|
| Breathing | Cannot breathe, choking, wheezing, turning blue or purple |
| Unresponsive | Unconscious, passed out, will not wake, not moving |
| Heart | Chest pain or pressure, heart attack |
| Stroke or sudden confusion | Face drooping, slurred speech, cannot speak or see, confused |
| Seizure | Seizure, jerking, shaking that will not stop |
| Injury | Any bleeding or wound, bad burn, broken bone, serious fall |
| Fire | Fire, smoke, flames, burning, sparks, explosion |
| Gas | Smell or sound of leaking gas, rotten eggs |
| Carbon monoxide | Alarm; generator or grill indoors; people sick near a heater or generator |
| Electrical | Downed line, live wire, electric shock, water near electrics |
| Trapped or collapse | Cannot get out, roof or tree down on a home, tornado warning |
| Water | Drowning, swept away, fast-rising water, vehicle in water |
| Heat illness | Heat stroke, or heat with confusion, vomiting or no sweating |
| Poisoning | Overdose, swallowed medicine or chemicals |
| Allergic reaction | Swollen throat, tongue or face, hives |
| Violence or self-harm | Weapon, attack, break-in, suicidal statements |
| Childbirth | In labor, contractions |
| Medical equipment | Ventilator, oxygen, dialysis or insulin problem |
| Direct request | "Call 911", "send help", "this is an emergency" |

## Known limits

Fixed patterns miss many real descriptions. On a set of phrases that was not used to tune them, they caught **9 of 30** danger descriptions and wrongly escalated 0 of 15 ordinary questions. This is one small check, with phrases written by the author of the rules, not an accuracy measurement. Examples missed: "he got hit by a car", "hes got a fever of 105", "current pulled my friend under".

- The fixtures in `shared/safety-fixtures.json` were used to write the rules, so passing them does not show how well the rules work on new wording.
- English only. Descriptions in Spanish or other languages are not recognised.
- Some harmless questions escalate, such as "how do I use a fire extinguisher".

A screen that accepts a description must therefore not rely on these rules alone. When no sign is found, the text screen asks "Is anyone hurt, trapped or in danger?" Yes and Not sure show the 911 instruction. No keeps the usual reminder.

## Related

[Safety and privacy](SAFETY_AND_PRIVACY.md) · [Test strategy](TEST_STRATEGY.md)
