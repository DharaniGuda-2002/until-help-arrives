# Backend

One Fastify service (TypeScript, Node.js 22.18 or later, no build step). It helps the app understand a typed description when there is internet. The app works without it.

| Endpoint | Purpose |
|---|---|
| `GET /api/v1/health` | Liveness. No paid calls. |
| `POST /api/v1/emergency/interpret` | Sorts and quotes a description. Never returns instructions. |

The app calls it only when built with this service's address (`EXPO_PUBLIC_API_URL`). It is not deployed.

## Run

```bash
npm ci
cp .env.example .env
npm run dev
```

Set `CLAUDE_MODEL` to a Claude model ID and `ANTHROPIC_API_KEY` to a key in `.env`. Never commit `.env`. Each interpretation request to a running server uses paid credits. Tests do not.

## Check

```bash
npm run typecheck && npm run lint && npm test
```

## Try the real Claude API

```bash
npm run try-claude
```

This sends the 45 made-up descriptions in `evals/descriptions.json` to Claude and compares the result with the phone's danger-sign rules. It uses paid credits and never runs in CI. It is a small check, not an accuracy measurement.

## Find official sources

```bash
npm run find-sources
```

Set `TAVILY_API_KEY` in `.env` first. The command searches for official pages about the first four guides with Tavily, and saves their text in `knowledge/review/`, one file for each guide. Git ignores that folder, because some of the text is under copyright.

- Only pages on the exact-hostname allowlist are kept, and every redirect is checked.
- The text is for a person to review. Nothing is approved or shown in the app.
- It uses Tavily credits and never runs in CI. A topic searched in the last seven days is skipped. Add `-- --force` to search again.

## Privacy

Descriptions are sent to the Claude API and are not stored or logged here. Logs hold the method, route, status and timing, never the body, query string or IP address.

## Before deploying

- Rate limits are kept in memory for each running instance. Cap the number of instances and set a spending limit for the API key.
- Check the Claude API data retention terms for the chosen model, and check that the app's privacy text still matches.
