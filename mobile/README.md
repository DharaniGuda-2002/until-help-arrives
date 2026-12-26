# Until Help Arrives: mobile app

Expo app (TypeScript, Expo Router). Early development: navigation and Home are built; Prepare, Map, Recovery and Get Help Now are placeholders.

```bash
npm ci
npm start
```

Checks, also run in CI:

```bash
npm run typecheck && npm run lint && npm test
```

Colors, spacing and type live in `src/theme/tokens.ts`. Use those tokens instead of hard-coded values.
