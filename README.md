# Until Help Arrives

**An emergency guide for homes in Raleigh and Durham, North Carolina. It tells you what to do in the first minutes, even without internet.**

When something goes wrong at home, it is hard to search, read and think clearly. This app gives you short steps from official sources, helps you prepare what to tell 911, and shows where to find help nearby.

> **Important:** This app does not call 911, dispatch responders, or contact emergency services. In an emergency, contact 911 yourself. The app is not a substitute for emergency responders, medical professionals or official instructions.

## Demo

[![A sped-up walkthrough of the app: the kitchen fire guide, the emergency brief, describing an emergency, practice, the emergency kit, nearby help and dark mode](docs/demo/preview.gif)](docs/demo/until-help-arrives-demo.mp4)

[Watch the full video](docs/demo/until-help-arrives-demo.mp4) (2 minutes, no sound). It shows the app's real screens running in a browser, not on an iPhone, so the live map is missing. All details typed in it are made up.

## What it does

| When | What you can do |
|---|---|
| **During an emergency** | Choose what is happening, type it or say it. See official steps, have them read aloud, prepare a short brief for the 911 dispatcher, or play a loud message that asks people nearby for help. |
| **Before** | Save a household profile and family plan, build an emergency kit, and practice with short questions. |
| **After** | Find official help for housing, food, repairs and money, and keep a recovery checklist. |
| **Any time** | Find hospitals and crisis centers on a map or in a list. |

### What makes it different

- **It works offline.** Published guides, your plan and the help sound are on the phone.
- **AI never writes the steps.** Each step uses the exact words of an official source, and a person approves the whole guide before it is published.
- **It warns first.** The phone checks your words for danger signs with fixed rules. This needs no internet, and AI cannot turn a warning off.
- **It is private.** There is no account. Your plan and profile are never sent to a server, and your words go to an AI service only if you allow it.

## User flow

The whole app, from Home. **Get Help Now** is on every main screen.

<p align="center">
  <img src="docs/diagrams/whole-app.png" width="641" alt="Home leads to Get Help Now, Prepare, Map, Recovery and Settings. Get Help Now has the steps, the 911 brief and the help sound.">
</p>

What happens after you tap **Get Help Now**:

<p align="center">
  <img src="docs/diagrams/get-help-now.png" width="480" alt="You speak, type or choose from a list. The phone checks your words for danger signs. If it finds none, it asks if anyone is hurt, trapped or in danger. Any danger shows Call 911 yourself now. You then choose the closest situation and see official steps or links, followed by the emergency brief.">
</p>

A reminder to call 911 yourself stays at the top of every emergency screen, whichever way you go.

## Architecture

The app does the important work on the phone. The server is optional: it suggests a situation, shows weather alerts and delivers new guides. If it is missing or fails, the guides still open.

<p align="center">
  <img src="docs/diagrams/architecture.png" width="652" alt="The phone holds the app screens, the danger-sign rules and a SQLite database, and works offline. Over the internet, the app can reach an optional server and OpenFreeMap. The server holds the published guides and calls the Claude API and the Weather Service.">
</p>

**How to read it**

- **Teal** runs on the phone and works offline. **Tan** is the server.
- **Dotted lines** need internet. Voice input also needs it on some phones, which use Apple or Google to turn speech into words.
- Your words go to the server and Claude only if you allow it. The Claude key stays on the server and is never in the app.
- Before the phone saves a new guide, it checks that the file is complete and valid. If not, it keeps the guides it has.

**Where does the server run?** It is planned for Google Cloud, but it is not there yet. The server is written and tested, and its container is built on every pull request, but it runs only on a developer's computer. The app was built to work without a server, so the guides came first. The [deployment guide](docs/DEPLOYMENT.md) has the steps for Cloud Run.

| Google Cloud service | Planned use | State |
|---|---|---|
| Cloud Run | Runs the server, and scales down to nothing when nobody uses it | Files ready |
| Secret Manager | Keeps the Claude key | Steps written |
| Cloud Build and Artifact Registry | Build and store the container | Files ready |
| Cloud Logging | Errors and timing, without anyone's words or IP address | Steps written |
| Firestore and Cloud Scheduler | Store guides under review, and check sources on a schedule | Later. Not built |

## How AI is used

AI helps the app understand you. It never decides that you are safe, and it never writes emergency steps.

### From your words to the right guide

<p align="center">
  <img src="docs/diagrams/ai-flow.png" width="620" alt="Your words go to the danger-sign rules on the phone and, only if you allow it, through the server to Claude. Code checks the answer. Warning words show Call 911 yourself now, and the best match becomes a suggestion. Without an answer, the full list still works. You choose the situation.">
</p>

The list opens without waiting for Claude. AI can add a 911 warning, but it cannot remove one.

### How a guide gets into the app

<p align="center">
  <img src="docs/diagrams/guide-approval.png" width="800" alt="Tavily collects official pages, a person approves each page, and every quote must match exactly. The owner then approves the full guide, and it ships in the app.">
</p>

### AI concepts in this project

| Concept | What it means here | Where |
|---|---|---|
| **Intent classification** | Claude matches your words to one of six situations, or to none. | [`claude.service.ts`](backend/src/services/claude.service.ts) |
| **Structured output** | Claude must answer in a fixed format, not free text. Any other answer is thrown away. | [`emergency.ts`](backend/src/types/emergency.ts) |
| **Grounding** | Facts and warnings from Claude must be your own words. Code checks this, so an invented fact is dropped. Guide steps must match official pages exactly. | [`claude.service.ts`](backend/src/services/claude.service.ts), [`review.service.ts`](backend/src/services/review.service.ts) |
| **Guardrails** | Fixed rules on the phone decide on danger signs first. Claude can only add a warning. | [`safety.rules.ts`](mobile/src/modules/emergency/safety.rules.ts) |
| **Prompt injection defense** | Your words are treated as data, not as instructions. Claude has no tools, and its text is never shown as advice. | [`claude.service.ts`](backend/src/services/claude.service.ts) |
| **Handling uncertainty** | If your words are unclear, the app offers up to three matches or asks for more detail. The question's wording is fixed. | [`Suggestion.tsx`](mobile/src/modules/emergency/Suggestion.tsx) |
| **Human in the loop** | You choose the situation. A person approves every source and guide. | [`review.ts`](backend/knowledge/review.ts) |
| **Fallback** | If Claude is slow, wrong or offline, the full list and saved guides still work. | [`api.client.ts`](mobile/src/modules/emergency/api.client.ts) |
| **Evaluation** | 45 made-up descriptions compare Claude with the phone's rules: missed danger, needless warnings, speed and tokens. It is a small check, not a measure of accuracy. | [`evals`](backend/evals/run.ts) |
| **Consent and privacy** | The app asks before it sends anything to Claude. The server does not store or log your words. | [`AiConsent.tsx`](mobile/src/modules/emergency/AiConsent.tsx) |

**Left out on purpose:** there is no chatbot, AI agent, vector database or AI-written answer. The app finds a guide by its situation, so the same choice always opens the same approved text.

More detail: [AI design](docs/AI_DESIGN.md).

## Tech stack

| Part | Built with | Why |
|---|---|---|
| Mobile app | React Native, Expo, TypeScript, Expo Router | One codebase for iPhone and Android |
| Storage on the phone | SQLite | Guides and plans open without internet |
| Map | MapLibre with OpenFreeMap | Free, with no map account or key |
| Voice | The phone's own speech recognition and voices | The server never receives your audio |
| Backend | Node.js, TypeScript, Fastify, Zod | Small, and checks everything it receives |
| AI | Claude API, with structured output | Matches a description to a situation. It never writes guidance |
| Finding sources | Tavily | Searches only a fixed list of official websites |
| Weather | National Weather Service | Official alerts, with no key |
| Tests | Jest, React Native Testing Library, Vitest, GitHub Actions | Run on every pull request, with no paid API calls |
| Hosting (planned) | Google Cloud Run, Secret Manager, later Firestore | Pay only for use. Not set up yet |

## Status

Early development. The app builds and opens on an iPhone, and [phone testing](docs/PHONE_TEST.md) is in progress. It is not in the App Store or on Google Play.

- **Screens:** the planned screens are built. Family Safety Check-in is left for later.
- **Guides:** kitchen fire is published. Extreme heat, power outage and carbon monoxide are drafts, so the app shows official links for them instead of steps.
- **Backend:** it runs on a developer's computer and is not deployed.
- **Android:** not tried on a real phone yet.

## Run it

You need Node.js 22.18 or later in version 22, or version 24. An iPhone build also needs a Mac with Xcode and CocoaPods.

Run the app on a connected iPhone:

```bash
cd mobile
npm ci
npx expo run:ios --device --configuration Release
```

Run the tests, in `mobile` or `backend`:

```bash
npm ci
npm run typecheck && npm run lint && npm test
```

The app needs no server or keys. To add suggestions and weather alerts, see [the backend guide](backend/README.md).

## Project layout

| Folder | What is in it |
|---|---|
| [`mobile`](mobile/README.md) | The app |
| [`backend`](backend/README.md) | The server, and the tools for reviewing and publishing guides |
| `docs` | Product, design, safety and testing documents. `docs/diagrams` has the pictures above and their Mermaid sources |
| `shared` | Test examples for the danger-sign rules |

## Learn more

- **Product:** [brief](docs/PRODUCT_BRIEF.md) and [detailed workflows](docs/WORKFLOWS.md)
- **Safety and privacy:** [the rules every change must follow](docs/SAFETY_AND_PRIVACY.md) and [danger signs](docs/SAFETY_RULES.md)
- **Design:** [high-level design](docs/HLD.md), which includes planned parts, [low-level design](docs/LLD.md) and [decisions](docs/adr/README.md)
- **Deployment:** [guide](docs/DEPLOYMENT.md)

## Background

This project grew out of a hackathon prototype, [tavily-hackathon-starter](https://github.com/DharaniGuda-2002/tavily-hackathon-starter) (Python and FastAPI). Ideas, prompts, trusted-domain lists and test questions were carried over. Its code was not.
