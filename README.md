# Until Help Arrives

A location-aware emergency preparedness and response companion for people in the Raleigh–Durham Triangle, North Carolina.

When something goes wrong at home, the app helps you understand what to do, shows official emergency guidance, prepares information you can tell emergency responders, and finds nearby help. Essential guidance works offline.

> **Important:** This app does not call 911, dispatch responders, or contact emergency services. In an emergency, contact 911 yourself. The app is not a substitute for emergency responders, medical professionals or official instructions.

## Status

Early development. Screens are not designed yet. Work proceeds one workflow at a time through GitHub Issues and Pull Requests, test-first.

## Planned stack

- Mobile: React Native + Expo (TypeScript, Expo Router, Expo SQLite)
- Backend: Node.js + TypeScript + Fastify on Google Cloud Run, Firestore
- AI and retrieval: Claude API, Tavily Search/Extract (backend only)

## Background

This project grows out of a hackathon prototype: [tavily-hackathon-starter](https://github.com/DharaniGuda-2002/tavily-hackathon-starter) (Python/FastAPI). Ideas, prompts, trusted-domain lists and test questions are ported from it; its code is not reused directly.

## Documentation

Start with [docs/PRODUCT_BRIEF.md](docs/PRODUCT_BRIEF.md) and [docs/SAFETY_AND_PRIVACY.md](docs/SAFETY_AND_PRIVACY.md). Architecture: [HLD](docs/HLD.md), [LLD](docs/LLD.md), [workflows](docs/WORKFLOWS.md). Decisions: [docs/adr](docs/adr/README.md).

Check the docs with `scripts/check-docs.sh`.
