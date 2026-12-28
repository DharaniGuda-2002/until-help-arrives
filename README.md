# Until Help Arrives

A location-aware emergency preparedness and response companion for people in the Raleigh–Durham Triangle, North Carolina.

When something goes wrong at home, the app helps you understand what to do, shows official emergency guidance, prepares information you can tell emergency responders, and finds nearby help. Essential guidance works offline.

> **Important:** This app does not call 911, dispatch responders, or contact emergency services. In an emergency, contact 911 yourself. The app is not a substitute for emergency responders, medical professionals or official instructions.

## Demo

[![A sped-up walkthrough of the app: the kitchen fire guide, the emergency brief, describing an emergency, practice, the emergency kit, nearby help and dark mode](docs/demo/preview.gif)](docs/demo/until-help-arrives-demo.mp4)

[Watch the full video](docs/demo/until-help-arrives-demo.mp4) (2 minutes, no sound). It shows the app's real screens running in a browser, not on an iPhone, so the live map is missing. All details typed in it are made up.

## Status

Early development. The app builds and opens on an iPhone, and [phone testing](docs/PHONE_TEST.md) is in progress. It is not in the App Store or on Google Play.

- The planned screens are built. Family Safety Check-in is left for later.
- One emergency guide is published: kitchen fire. Extreme heat, power outage and carbon monoxide are drafts, so the app shows official links for them instead of steps.
- The backend works on a developer's computer and is not deployed.

Work proceeds one workflow at a time through GitHub Issues and Pull Requests, test-first.

## Stack

- Mobile: React Native + Expo (TypeScript, Expo Router, Expo SQLite)
- Backend: Node.js + TypeScript + Fastify, planned for Google Cloud Run with Firestore
- AI and retrieval: Claude API, Tavily Search/Extract (backend only)

## Background

This project grows out of a hackathon prototype: [tavily-hackathon-starter](https://github.com/DharaniGuda-2002/tavily-hackathon-starter) (Python/FastAPI). Ideas, prompts, trusted-domain lists and test questions are ported from it; its code is not reused directly.

## Documentation

Start with [docs/PRODUCT_BRIEF.md](docs/PRODUCT_BRIEF.md) and [docs/SAFETY_AND_PRIVACY.md](docs/SAFETY_AND_PRIVACY.md). Architecture: [HLD](docs/HLD.md), [LLD](docs/LLD.md), [workflows](docs/WORKFLOWS.md). Decisions: [docs/adr](docs/adr/README.md).

Check the docs with `scripts/check-docs.sh`.
