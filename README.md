# Say / Play

**Type a thought. Get something you can touch.**

A prompt can give you a poster with knobs to turn, a triangle that ranks weekend trips, or a timeline you can stretch. Follow-up prompts change the same card. Built with React, TypeScript and the official A2UI renderer.

![The poster mixer with a custom After Hours print](docs/poster.png)

## Try a conversation

1. Select **Pick a getaway**. Drag the dot toward Outdoors, Culture or Value. Try “Keep it cheap” and watch the ranking change.
2. Select **Plan a day** on the winning city. Drag a divider, then type “Give me another hour outside.” The plan redistributes the time across four stops.
3. Select **Make a trip poster**. Your city and itinerary hours appear on the print. Try “Call it North Shore,” then “Make it blue.”
4. Type **Animate it**. The renderer adds a playback strip to the existing card. Pause on your favorite frame and save a 1600 × 2000 PNG. With reduced motion enabled, press Play to start.
5. Type **undo** or use the version arrows. Open **How it works** for the current data and A2UI message history.

Type `/` or tap the plus button for example prompts. A new chat clears the view. You can restore the last chat from the empty screen. Reloading the page resets the demo.

## Run locally

Use Node 22.12+ and npm.

```sh
npm ci
npm run dev
```

Open [localhost:5178](http://127.0.0.1:5178). No API key or backend is required. Fonts ship with the app.

- `npm run build` checks TypeScript and builds the static app in `dist/`.
- `npm run preview` serves the production build.
- `npm test` runs Playwright with local Chrome. Keep the dev server running in another terminal. Set `URL` to test a different address, `BROWSER=chromium` to use an installed Playwright Chromium or `OUTPUT_DIR` to change the screenshot folder.

## What runs where

- [Intent matching](src/model.ts) uses local rules and sample data. It recognizes three families of prompts, variations and follow-ups. There is no LLM or live travel service. The city scores, itinerary timing and event details are illustrative.
- [The catalog](src/surfaces.tsx) registers eight components with the official SDK. A2UI 1.0 messages create surfaces, change data and add or remove playback controls. Bindings connect each preview to its controls. A2UI action events carry the winning trip into the planner and the planner into the poster.
- [The chat](src/main.tsx) hosts each surface with `A2uiSurface`, keeps prompt versions in memory and exposes the message inspector. Follow-ups target the latest card. Manual changes are captured before the next prompt.
- [Poster rendering](src/Poster.tsx) draws procedural artwork on canvas. [Travel widgets](src/Travel.tsx) handle ranking and schedule changes. Accessible buttons and keyboard controls accompany the draggable interfaces.

The chat layout draws on [Vercel’s generative UI preview](https://ai-sdk-preview-rsc-genui.vercel.app/). The prompt picker and version controls draw on examples from [React Bits](https://reactbits.dev/micro/prompt-bar) and [React Bits Pro](https://pro.reactbits.dev/docs/app-ui/ai-chat). These interactions are implemented locally.

## More views

[Weekend picks](docs/trip.png) · [Day planner](docs/day.png) · [Playback](docs/animated.png) · [Mobile](docs/mobile.png)
