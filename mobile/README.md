# Until Help Arrives: mobile app

Expo app (TypeScript, Expo Router). Early development: no designed screens yet.

```bash
npm ci
npm start
```

Checks, also run in CI:

```bash
npm run typecheck && npm run lint && npm test
```

Colors, spacing and type live in `src/theme/tokens.ts`. Use those tokens instead of hard-coded values.
