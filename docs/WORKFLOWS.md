# User Workflows

> Status: **draft, not implemented.** Each workflow becomes one GitHub issue and PR (see [order](#development-order)). Workflow 11 is backlog.

## Workflow 1: Main navigation

```mermaid
flowchart TD
    A["Open App"] --> B["Home"]
    B --> C["Prepare"]
    B --> D["Get Help Now"]
    B --> E["Map"]

    C --> F["Readiness Profile"]
    C --> G["Emergency Kit"]
    C --> H["Family Plan"]
    C --> I["Practice Mode"]

    E --> J["Nearby Help"]
    E --> K["Local Alerts"]

    B --> L["Recovery"]
```

## Workflow 2: Emergency response

```mermaid
flowchart TD
    A["Get Help Now"] --> B{"Input method"}
    B --> C["Voice"]
    B --> D["Text"]
    B --> E["Emergency category"]

    C --> F["Interpret description"]
    D --> F
    E --> F

    F --> G["Apply deterministic safety rules"]
    G --> H{"Potential immediate danger?"}

    H -->|Yes| I["Show instruction to contact 911"]
    I --> J["Show relevant approved safety guidance"]
    J --> K["Emergency Briefing Card"]

    H -->|No| L{"Supported scenario?"}
    L -->|Yes| M["Load approved playbook"]
    L -->|No| N["Safe fallback"]
    M --> O["Display step-by-step guidance"]
    N --> O
    O --> P["Official sources"]
    P --> Q["Nearby help"]
```

Deterministic rules run first on the device, before interpretation completes; see [LLD](LLD.md#emergency-workflow--module-interaction).

## Workflow 3: Voice interaction

```mermaid
flowchart TD
    A["Tap microphone"] --> B{"Permission granted?"}
    B -->|No| C["Offer text and category selection"]
    B -->|Yes| D["Record voice"]
    D --> E["Speech-to-text"]
    E --> F["Display transcript"]
    F --> G{"Transcript correct?"}
    G -->|No| D
    G -->|Yes| H["Emergency workflow"]
    H --> I["Display guidance"]
    I --> J["Option to read aloud"]
```

The user can also edit the transcript as text instead of re-recording. Danger signs are checked while the user speaks. Read aloud starts only after a tap, on the guide screen. If speech is missing, refused or fails, the screen says so and offers typing.

## Workflow 4: Audible help

```mermaid
flowchart TD
    A["User activates Play Help Sound"] --> B["Load local prerecorded audio"]
    B --> C["Play audible help message"]
    C --> D{"Continue playing?"}
    D -->|Yes| C
    D -->|No| E["Stop playback"]
```

Never triggered automatically. If playback fails, the app says the sound could not be played.

## Workflow 5: Emergency Briefing Card

```mermaid
flowchart TD
    A["Emergency interaction"] --> B["Extract user-reported facts"]
    B --> C["Organize structured information"]
    C --> D["Create briefing card"]
    D --> E["Display for review"]
    E --> F{"Accurate?"}
    F -->|No| G["User corrects information"]
    G --> D
    F -->|Yes| H["User reads or shows card to dispatcher"]
```

## Workflow 6: Prepare

```mermaid
flowchart TD
    A["Prepare"] --> B["Readiness Profile"]
    A --> C["Emergency Kit"]
    A --> D["Family Emergency Plan"]
    A --> E["Practice Mode"]

    B --> F["Save household details"]
    C --> G["Track preparation items"]
    D --> H["Save contacts and meeting locations"]
    E --> I["Choose simulated emergency"]
    I --> J["Answer scenario questions"]
    J --> K["Review approved guidance"]
```

## Workflow 7: Local map

```mermaid
flowchart TD
    A["Open Map"] --> B{"Location permission?"}
    B -->|Yes| C["Read device location"]
    B -->|No| D["Choose Raleigh or Durham"]
    C --> E["Load saved resources"]
    D --> E
    E --> F["Show map and markers"]
    F --> G["Select resource"]
    G --> H["Show address and source"]
    H --> I["Directions or contact"]
```

Phone numbers are text only, and directions open the phone's maps app ([ADR 0009](adr/0009-phone-numbers-and-directions.md)). The map comes from OpenFreeMap, and the location is read once after a tap ([ADR 0010](adr/0010-map-provider-and-location.md)). The lists work without either.

## Workflow 8: Tavily knowledge updates

```mermaid
flowchart TD
    A["Cloud Scheduler"] --> B["Tavily search"]
    B --> C["Validate approved domain"]
    C --> D["Extract official content"]
    D --> E["Compare content hash"]
    E --> F{"Changed?"}
    F -->|No| G["Update check timestamp"]
    F -->|Yes| H["Create candidate"]
    H --> I["Claude summarizes changes"]
    I --> J["Human review"]
    J --> K{"Approved?"}
    K -->|No| L["Reject candidate"]
    K -->|Yes| M["Update approved knowledge"]
    M --> N["Publish knowledge release"]
    N --> O["Mobile sync"]
```

## Workflow 9: Recovery

```mermaid
flowchart TD
    A["Open Recovery"] --> B{"Immediate danger?"}
    B -->|Yes| C["Return to emergency guidance"]
    B -->|No| D["Select recovery need"]
    D --> E["Accommodation"]
    D --> F["Food and essential supplies"]
    D --> G["Damage reporting"]
    D --> H["Utility restoration"]
    D --> I["Financial and community assistance"]
    E --> J["Find official resources"]
    F --> J
    G --> J
    H --> J
    I --> J
    J --> K["Create recovery checklist"]
```

## Workflow 10: Practice Mode

```mermaid
flowchart TD
    A["Open Practice Mode"] --> B["Choose scenario"]
    B --> C["Show simulated emergency"]
    C --> D["User chooses action"]
    D --> E["Evaluate against approved playbook"]
    E --> F["Display explanation and sources"]
    F --> G{"Practice again?"}
    G -->|Yes| B
    G -->|No| H["Finish"]
```

Every practice screen is visibly labelled as practice.

## Workflow 11: Family Safety Check-in — Backlog

```mermaid
flowchart TD
    A["Safety Check-in"] --> B["Choose trusted contact"]
    B --> C["Select status"]
    C --> D["I'm safe"]
    C --> E["I need assistance"]
    C --> F["Cannot return home"]
    C --> G["Please contact me"]
    D --> H["Review and confirm"]
    E --> H
    F --> H
    G --> H
    H --> I["Share with selected contact"]
```

Not in the initial release.

## Development order

Stage 3 (development foundation) first, then one issue and PR each:

1. Mobile navigation and Home.
2. Emergency category selection and offline playbook retrieval.
3. Emergency safety rules.
4. Text-based emergency interpretation with Claude.
5. Contextual clarification.
6. Emergency Guidance and source presentation.
7. Emergency Briefing Card.
8. Voice input and transcript correction.
9. Spoken instructions and audible help.
10. Tavily trusted-source discovery.
11. Knowledge review and publishing.
12. Offline knowledge synchronization.
13. Map and nearby resources.
14. Local emergency information and weather alerts.
15. Preparedness profile.
16. Emergency Kit Builder.
17. Family Emergency Plan.
18. Emergency Practice Mode.
19. Recovery workflows.
