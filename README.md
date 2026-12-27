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

Try “Show fonts for Night Swim” to compare Anton, Fraunces, Unbounded and Monoton. Click **Aa** in a poster to edit its title. The separate **Type** menu in the header switches interface typography. Try “Give me 12 minutes to focus” for a draggable timer or “Choose between tacos, pizza or sushi” for an editable wheel. **Surprise me** picks an example from another category.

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

## Optional GPT-6 Luna mode

1. Save an OpenAI project key as `OPENAI_API_KEY` in a local `.env.local` file beside `package.json`. Keep it out of source control. Use the server variable without a `VITE_` prefix.
2. Restart the local server and select **Enable GPT-6 Luna** below the composer.
3. Type “Plan a relaxed day in Kyoto with gardens and a long lunch.” The planner can use a custom location and four suggested stops. Always verify opening hours and travel times.

The opt-in switch resets on reload. When enabled, typed requests and current card values go through [the local server](vite.config.mjs) to OpenAI's Responses API. This uses separately billed API credits. Clickable examples, direct manipulation, undo and redo stay local. A small structured response selects a supported card and proposes changes. [The client](src/plan.ts) checks the result before rendering. On API failure a notice appears and local matching takes over.

The API adapter is intended for local development and preview on loopback only. Static hosting of `dist/` supports the offline experience. A public model-backed deployment would need its own authenticated server with per-user usage controls. Browser tests intercept the model endpoint and use a fixture.

## What runs where

- [Intent matching](src/model.ts) uses local rules and sample data. It recognizes five families of prompts, variations and follow-ups. The city scores, itinerary timing and event details are illustrative.
- [The catalog](src/surfaces.tsx) registers thirteen components with the official SDK. A first A2UI 1.0 message draws the preview. A second message adds its controls. Local animation timing makes those stages visible. Reduced motion skips the stagger. Follow-ups update data and can add or remove playback and typography controls. Bindings connect each preview to its controls. A2UI action events carry the winning trip into the planner and the planner into the poster.
- [The chat](src/main.tsx) hosts each surface with `A2uiSurface`, keeps prompt versions in memory and exposes the message inspector. Follow-ups target the latest card. Manual changes are captured before the next prompt.
- [Poster rendering](src/Poster.tsx) draws procedural artwork on canvas. [Travel widgets](src/Travel.tsx) handle ranking and schedule changes. Accessible buttons and keyboard controls accompany the draggable interfaces.

[Timers and wheels](src/round.tsx) use browser time and local state. [The type sampler](src/type.tsx) previews the poster’s live title. Its interface preference is saved in the browser.

The chat layout draws on [Vercel’s generative UI preview](https://ai-sdk-preview-rsc-genui.vercel.app/). The prompt picker and version controls draw on examples from [React Bits](https://reactbits.dev/micro/prompt-bar) and [React Bits Pro](https://pro.reactbits.dev/docs/app-ui/ai-chat). These interactions are implemented locally.

## More views

[Type sampler](docs/sampler.png) · [Timer](docs/timer.png) · [Wheel](docs/wheel.png) · [Weekend picks](docs/trip.png) · [Day planner](docs/day.png) · [Playback](docs/animated.png) · [Mobile](docs/mobile.png)
