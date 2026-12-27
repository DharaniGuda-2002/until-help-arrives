# Until Help Arrives: mobile app

Expo app (TypeScript, Expo Router). Early development: navigation, Home, the situation picker, offline guide storage, the on-device danger-sign rules, describing by text or voice, reading guidance aloud, and the help sound are built. With a server address, the app also suggests a situation. Every guide opens the emergency briefing card, which works offline. The kitchen fire guide is included. Every other situation shows the 911 reminder and official sources until its guide is approved. With a server address, Home shows National Weather Service alerts. Nearby help shows eight approved places on a map and in lists. Prepare has the household profile, the emergency plan and the emergency kit checklist, which stay on the phone. Recovery links to official pages for five needs and has a checklist for the user's own tasks. Practice mode has two questions, about a kitchen fire. Settings has light or dark mode, the saved guides, a starting city, privacy with deleting saved data, and sources.

```bash
npm ci
npm start
```

Voice input and the map need a development build (`npx expo run:ios` or `npx expo run:android`). In Expo Go, the voice screen offers typing instead, and Nearby help shows only the lists.

To test on a real phone, follow [the phone test checklist](../docs/PHONE_TEST.md).

Checks, also run in CI:

```bash
npm run typecheck && npm run lint && npm test
```

Colors, spacing and type live in `src/theme/tokens.ts`. Use those tokens instead of hard-coded values.

## Server address

Set `EXPO_PUBLIC_API_URL` in `.env` to the backend's address, without a slash at the end. Without it, the app makes no requests: descriptions never leave the phone, the text screen shows no suggestion, guides are not updated, and there are no weather alerts. The address is built into the app, so never put a key in it. See `../backend/README.md` to run the backend.

## Places

Nearby help shows the verified places in `resources` in `assets/playbooks/release.json`. There are eight: six hospitals and two crisis centers. Shelters and cooling stations that open only for an event are left out. Check every place again before a launch, and after that at least twice a year. To change them with the owner's approval, edit that list, raise `version`, and update the approved list in `src/modules/knowledge/__tests__/release.test.ts`. Each place needs an official source on the allowlist, or on the list for places in `src/modules/knowledge/trusted-hosts.ts`, and a verification date.

## Offline guides

`assets/playbooks/release.json` ships with the app and is saved to SQLite on first launch. If the database cannot be opened, the app reads the file directly. To add an owner-approved guide, use `npm run review` in `../backend`, then update the approved list in `src/modules/knowledge/__tests__/release.test.ts`. A release with a missing source, an untrusted link or steps out of order is rejected as a whole.

With a server address, the app checks for a newer release at each launch and saves it if it is valid. See `../docs/OFFLINE_DESIGN.md`.
