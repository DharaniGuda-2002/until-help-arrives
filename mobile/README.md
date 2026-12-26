# Until Help Arrives: mobile app

Expo app (TypeScript, Expo Router). Early development: navigation, Home and the situation picker are built. No approved emergency guides are included yet, so every situation shows the 911 reminder and official sources. Prepare, Map and Recovery are placeholders.

```bash
npm ci
npm start
```

Checks, also run in CI:

```bash
npm run typecheck && npm run lint && npm test
```

Colors, spacing and type live in `src/theme/tokens.ts`. Use those tokens instead of hard-coded values.
