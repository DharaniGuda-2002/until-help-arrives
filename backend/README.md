# Backend

One Fastify service (TypeScript, Node.js 22.18 or later, no build step). It helps the app understand a typed description when there is internet. The app works without it.

| Endpoint | Purpose |
|---|---|
| `GET /api/v1/health` | Liveness. No paid calls. |
| `POST /api/v1/emergency/interpret` | Sorts and quotes a description. Never returns instructions. |
| `GET /api/v1/alerts?city=raleigh` | Active National Weather Service alerts, word for word. Free, no key. |

The app calls it only when built with this service's address (`EXPO_PUBLIC_API_URL`). It is not deployed.

## Run

```bash
npm ci
cp .env.example .env
npm run dev
```

Set `CLAUDE_MODEL` to a Claude model ID and `ANTHROPIC_API_KEY` to a key in `.env`. Never commit `.env`. Each interpretation request to a running server uses paid credits. Tests do not.

The National Weather Service asks callers to identify themselves. Before deploying, set `NWS_USER_AGENT` to a name and a contact address for the app. It may refuse a request without one.

## Check

```bash
npm run typecheck && npm run lint && npm test
```

## Try the real Claude API

```bash
npm run try-claude
```

This sends the 45 made-up descriptions in `evals/descriptions.json` to Claude and compares the result with the phone's danger-sign rules. It uses paid credits and never runs in CI. It is a small check, not an accuracy measurement.

## Offline guides

The server sends the app the release in `../mobile/assets/playbooks/release.json`, so a deployment must include that file. The server does not start if the file is missing or invalid. Deploy again after merging a new guide.

## Find official sources

```bash
npm run find-sources
```

Set `TAVILY_API_KEY` in `.env` first. The command searches for official pages about the first four guides with Tavily, and saves their text in `knowledge/review/`, one file for each guide. Git ignores that folder, because some of the text is under copyright.

- The pages quoted by the drafts in `knowledge/guides/` are listed in `knowledge/topics.ts` and are always fetched. Search results fill the remaining places, up to five pages for each guide.
- Only pages on the exact-hostname allowlist are kept, and every redirect is checked. American Red Cross pages are left out, because their terms do not allow collecting or reusing them. The app still links to them.
- The text is for a person to review, with the commands below. Nothing is approved or shown in the app.
- It uses Tavily credits and never runs in CI. A topic searched in the last seven days is skipped. Add `-- --force` to search again.

## Review pages and publish guides

```bash
npm run review
```

This lists the pages waiting for review and the other commands. It runs only on the owner's computer and uses no credits.

1. Read a page with `npm run review -- show <ID>`, and compare it with the live page. The saved copy can miss text, such as lists. For a page you approved before, it shows only what changed.
2. Approve it with `npm run review -- approve <ID>`, or reject it with `npm run review -- reject <ID> <reason>`.
3. Read the draft in `knowledge/guides/<guide>.json` and correct anything you disagree with. The first four guides have drafts. Only kitchen fire is approved and published. If you quote another page, list it in `knowledge/topics.ts`. The format is:

   ```json
   {
     "title": "...",
     "steps": [
       { "evidence": [{ "url": "https://...", "quote": "..." }] }
     ],
     "avoid": [],
     "practice": [
       {
         "situation": "...",
         "question": "...",
         "options": [
           { "title": "...", "description": "..." },
           { "title": "...", "description": "..." }
         ],
         "answer": 1,
         "stepId": "step-1"
       }
     ]
   }
   ```

   A step has no wording of its own. The app shows its quotes, joined in order.

   `practice` is optional. `answer` is the number of the option that matches the guide. `stepId` is the step or avoid item that the app shows as feedback, such as `step-1` or `avoid-2`.

4. Run `npm run review -- publish <guide>`. It shows the whole guide with its quotes and practice questions, and publishes only after you type the approval.
5. Add the guide to the list in `mobile/src/modules/knowledge/__tests__/release.test.ts`. That test fails until you do, so a guide cannot slip in by accident. Then open a pull request.

Each quote must be copied exactly from an approved page, including capital letters, or publishing stops. Check that a page's terms allow its text to be reused. The American Red Cross terms do not, so do not quote its pages. If an approved page changes later, the published guide stays, and `npm run review` tells you to check it.

## Privacy

Descriptions are sent to the Claude API and are not stored or logged here. Logs hold the method, route, status and timing, never the body, query string or IP address.

## Before deploying

Follow [the deployment guide](../docs/DEPLOYMENT.md). First:

- Check the county codes against the live weather service. These pages must name Wake and Durham:

  ```bash
  curl -A "weather-alerts-client" https://api.weather.gov/zones/county/NCC183
  curl -A "weather-alerts-client" https://api.weather.gov/zones/county/NCC063
  ```

- Rate limits are kept in memory for each running instance. Cap the number of instances and set a spending limit for the API key.
- Check the Claude API data retention terms for the chosen model, and check that the app's privacy text still matches.
