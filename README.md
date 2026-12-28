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

The app does the important work on the phone. The server is optional: it can suggest a situation, show weather alerts and deliver new guides. If it is missing or fails, the guides still open.

```mermaid
flowchart TB
    subgraph PHONE["Phone: works offline"]
        UI["App screens<br/>React Native"]
        RULES["Danger-sign rules"]
        DB[("SQLite<br/>guides, places, your plan")]
        UI --> RULES
        UI <--> DB
    end

    API["Optional server<br/>Node.js + Fastify<br/>not deployed yet"]
    REL["Published guides"]
    API --> REL

    CLAUDE["Claude API<br/>finds a match"]
    NWS["Weather Service<br/>official alerts"]
    TILES["OpenFreeMap<br/>map images"]

    UI <-.->|"Suggestions, new<br/>guides and alerts"| API
    API -.-> CLAUDE
    API -.-> NWS
    UI -.-> TILES

    classDef phone fill:#245967,stroke:#163B45,color:#FFFFFF
    class UI,RULES,DB phone
    classDef server fill:#F5E9CF,stroke:#8A6A1F,color:#3B2E0E
    class API,REL server
```

Dotted lines need internet. Your words go to the server and Claude only if you allow it. API keys stay on the server and are never in the app.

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

## Tech stack

| Part | Built with | Why |
|---|---|---|
| Mobile app | React Native, Expo, TypeScript, Expo Router | One codebase for iPhone and Android |
| Storage on the phone | SQLite | Guides and plans open without internet |
| Map | MapLibre with OpenFreeMap | Free, with no map account or key |
| Voice | The phone's own speech recognition and voices | The server never receives your audio |
| Backend | Node.js, TypeScript, Fastify, Zod | Small, and checks everything it receives |
| AI | Claude API | Matches a description to a situation. It never writes guidance |
| Finding sources | Tavily | Searches only a fixed list of official websites |
| Weather | National Weather Service | Official alerts, with no key |
| Tests | Jest, React Native Testing Library, Vitest, GitHub Actions | Run on every pull request, with no paid API calls |
| Hosting (planned) | Google Cloud Run, Firestore | Not set up yet |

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
