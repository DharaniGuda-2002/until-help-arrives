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

```mermaid
flowchart LR
    HOME(["Home"])
    HOME --> HELP["Get Help Now"]
    HOME --> PREP["Prepare"]
    HOME --> MAP["Map"]
    HOME --> REC["Recovery"]
    HOME --> SET["Settings"]

    HELP --> H1["Steps, 911 brief,<br/>help sound"]
    PREP --> P1["Profile, plan,<br/>kit, practice"]
    MAP --> M1["Hospitals and<br/>crisis centers"]
    REC --> R1["Official help and<br/>a checklist"]
    SET --> S1["Appearance, city,<br/>privacy, sources"]

    classDef urgent fill:#B42318,stroke:#7A1710,color:#FFFFFF
    classDef main fill:#245967,stroke:#163B45,color:#FFFFFF
    class HELP urgent
    class HOME main
```

What happens after you tap **Get Help Now**:

```mermaid
flowchart TD
    START(["Get Help Now"]) --> HOW{"How do you want<br/>to tell us?"}
    HOW -->|Speak| WORDS["Check your words"]
    HOW -->|Type| RULES{"Phone checks for<br/>danger signs"}
    WORDS --> RULES
    HOW -->|Choose from a list| GUIDE

    RULES -->|Found| CALL["Call 911 yourself now"]
    RULES -->|Not found| ASK{"Is anyone hurt,<br/>trapped or in danger?"}
    ASK -->|Yes or not sure| CALL
    ASK -->|No| PICK["Choose the closest situation"]
    CALL --> PICK

    PICK --> GUIDE{"Is there a<br/>published guide?"}
    GUIDE -->|Yes| STEPS["Official steps,<br/>with read aloud"]
    GUIDE -->|Not yet| LINKS["Links to<br/>official sources"]
    STEPS --> BRIEF["Emergency brief<br/>for the 911 call"]
    LINKS --> BRIEF

    classDef urgent fill:#B42318,stroke:#7A1710,color:#FFFFFF
    classDef main fill:#245967,stroke:#163B45,color:#FFFFFF
    class CALL urgent
    class START,STEPS,BRIEF main
```

A reminder to call 911 yourself stays at the top of every emergency screen, whichever way you go.

## Architecture

The app does the important work on the phone. The server is optional: it suggests a situation, shows weather alerts and delivers new guides. If it is missing or fails, the guides still open.

```mermaid
flowchart LR
    subgraph PHONE["Phone app: works offline"]
        VOICE["Voice<br/>speech to text,<br/>read aloud"]
        RULES["Danger-sign rules<br/>fixed code, no AI"]
        DB[("SQLite<br/>guides, places,<br/>plan, settings")]
        SOUND["Help sound<br/>saved recording"]
        UI["Screens<br/>React Native<br/>and Expo"]
        VOICE <--> UI
        RULES <--> UI
        DB <--> UI
        SOUND <--> UI
    end

    subgraph CLOUD["Google Cloud: planned"]
        INT["Cloud Run<br/>interprets words"]
        KNOW["Cloud Run<br/>sends new guides"]
        ALERT["Cloud Run<br/>gets alerts"]
        KEYS["Secret Manager<br/>Claude key"]
        LOGS["Cloud Logging<br/>no user text"]
    end

    subgraph OUTSIDE["Outside services"]
        CLAUDE["Claude API<br/>finds a match"]
        NWS["National<br/>Weather Service"]
        TILES["OpenFreeMap<br/>map images"]
    end

    UI -.->|"if you allow it"| INT
    UI -.-> KNOW
    UI -.-> ALERT
    INT -.-> CLAUDE
    ALERT -.-> NWS
    UI -.-> TILES

    classDef phone fill:#245967,stroke:#163B45,color:#FFFFFF
    classDef server fill:#F5E9CF,stroke:#8A6A1F,color:#3B2E0E,stroke-dasharray:6 4
    classDef ai fill:#5B3E96,stroke:#3B2766,color:#FFFFFF
    class UI,RULES,DB,SOUND phone
    class INT,KNOW,ALERT,KEYS,LOGS server
    class CLAUDE,VOICE ai
```

**How to read it**

- **Teal** runs on the phone and works offline. **Purple** uses AI. **Tan with a dashed border** is planned on Google Cloud.
- **Dotted lines** need internet. Voice input also needs it on some phones, which use Apple or Google to turn speech into words.
- The three Cloud Run boxes are one small Node.js and Fastify server. It limits how often and how much each caller can send.
- Before the phone saves a new guide, it checks that the file is complete and valid. If not, it keeps the guides it has.
- The Claude key stays on the server and is never in the app.

**Is it on Google Cloud today?** Not yet. The server is written and tested, and its container is built on every pull request, but it runs only on a developer's computer. The app was built to work without a server, so the guides came first. The [deployment guide](docs/DEPLOYMENT.md) has the steps for Cloud Run.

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

```mermaid
flowchart TD
    WORDS(["You type or speak"]) --> RULES["Phone checks for<br/>danger signs"]
    WORDS -.->|"only if you allow it"| INPUT["Server checks<br/>the request"]
    INPUT -.-> CLAUDE["Claude finds<br/>the best match"]
    CLAUDE -.-> VALID{"Does the answer<br/>fit the format?"}
    VALID -->|No, or no reply| LIST["Full list,<br/>no AI needed"]
    VALID -->|Yes| QUOTE["Code checks it<br/>uses your words"]
    QUOTE -->|Best match| SUGGEST["Suggested situation"]
    QUOTE -->|Warning words| WARN["Call 911 yourself now"]
    RULES -->|Danger sign| WARN
    RULES --> LIST
    SUGGEST --> YOU["You choose"]
    LIST --> YOU
    YOU --> GUIDE(["Approved guide<br/>or official links"])

    classDef phone fill:#245967,stroke:#163B45,color:#FFFFFF
    classDef server fill:#F5E9CF,stroke:#8A6A1F,color:#3B2E0E
    classDef ai fill:#5B3E96,stroke:#3B2766,color:#FFFFFF
    classDef urgent fill:#B42318,stroke:#7A1710,color:#FFFFFF
    class RULES,LIST,SUGGEST,YOU,GUIDE phone
    class INPUT,VALID,QUOTE server
    class CLAUDE ai
    class WARN urgent
```

The list opens without waiting for Claude. AI can add a 911 warning, but it cannot remove one.

### How a guide gets into the app

```mermaid
flowchart LR
    FIND["Tavily collects<br/>official pages"] --> READ["A person approves<br/>each page"]
    READ --> CHECK{"Is every quote<br/>an exact match?"}
    CHECK -->|No| STOP["Not published"]
    CHECK -->|Yes| OK["Owner approves<br/>the full guide"]
    OK --> APP(["Guide ships<br/>in the app"])

    classDef main fill:#245967,stroke:#163B45,color:#FFFFFF
    class OK,APP main
```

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
| `docs` | Product, design, safety and testing documents |
| `shared` | Test examples for the danger-sign rules |

## Learn more

- **Product:** [brief](docs/PRODUCT_BRIEF.md) and [detailed workflows](docs/WORKFLOWS.md)
- **Safety and privacy:** [the rules every change must follow](docs/SAFETY_AND_PRIVACY.md) and [danger signs](docs/SAFETY_RULES.md)
- **Design:** [high-level design](docs/HLD.md), which includes planned parts, [low-level design](docs/LLD.md) and [decisions](docs/adr/README.md)
- **Deployment:** [guide](docs/DEPLOYMENT.md)

## Background

This project grew out of a hackathon prototype, [tavily-hackathon-starter](https://github.com/DharaniGuda-2002/tavily-hackathon-starter) (Python and FastAPI). Ideas, prompts, trusted-domain lists and test questions were carried over. Its code was not.
