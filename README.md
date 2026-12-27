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

Try “Show fonts for Night Swim” to compare Anton, Fraunces, Unbounded and Monoton. Click **Aa** in a poster to edit its title. The **Interface fonts** menu switches the dark interface from its default, Inter. Drag horizontally across Twist or Density, or focus either control and use the arrow keys. Try “Give me 12 minutes to focus” for a draggable timer or “Choose between tacos, pizza or sushi” for an editable wheel. **Surprise me** picks another local example when Luna is off. With Luna on, it asks for a new connected challenge.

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

## Figma prototype

Open [the Figma prototype](http://127.0.0.1:5178/prototypes/figma/) on the same dev server. It has its own entry point and uses local prompt rules, without calling the chatbot API. The chatbot stays at `/`. Both pages are included in `npm run build`.

## Play a saved Luna mix

Open **How it works** and choose a mix, or open a link with the dev server running. These use saved plans and run without a key.

- [Spin Reels of Fate](http://127.0.0.1:5178/?mix=movie) combines an identity wheel, a three-minute improv round and an animated movie poster. Each spin changes the star and the countdown label. This example combines a live plan and its follow-up with the timer adjustment and final winner from the demo.
- [Oddband Poster Spin](http://127.0.0.1:5178/?mix=gig) spins up a band name and puts it on the print and four type specimens.
- [Oddball Sketch Sprint](http://127.0.0.1:5178/?mix=draw) gives you a new drawing subject on the timer. Press Start when you’re ready.

## Optional GPT-6 Luna mode

1. Save an OpenAI project key as `OPENAI_API_KEY` in a local `.env.local` file beside `package.json`. Keep it out of source control. Use the server variable without a `VITE_` prefix.
2. Restart the local server and select **Luna** in the composer.
3. Type “Plan a relaxed day in Kyoto with gardens and a long lunch.” The planner can use a custom location and four suggested stops. Always verify opening hours and travel times.

The opt-in switch resets on reload. When enabled, typed requests, Surprise me and current card values go through `/api/compose` to OpenAI's Responses API. This uses separately billed API credits. The five category shortcuts, saved mixes, direct manipulation, undo and redo stay local. Luna returns an ordered part list, connections and field changes. [The client](src/plan.ts) validates these against [the catalog](src/catalog.ts) and compiles them into one A2UI surface. On API failure a notice appears and local matching takes over.

For production, add `OPENAI_API_KEY` under Vercel's **Settings → Environment Variables** for **Production**, then deploy. [The Vercel function](api/compose.js) reads it on the server. Enable the variable for Preview only if you want previews to use API credits. If the key or function is absent, the chat stays in local mode. The Vite adapter still runs only on loopback.

The function limits request size, output tokens, concurrent calls, and requests per IP and per function instance. Those are not deployment-wide spending caps. Before promoting a public demo, configure a Vercel Firewall rate limit on `POST /api/compose` and review OpenAI project rate limits and usage alerts. Browser tests intercept the model endpoint and use fixtures. Run `npm run test:composition` to exercise all five connections, layout changes, undo, mobile layout, reduced motion and invalid responses.

### What Luna can compose

Luna can use each of the twelve parts once per surface. The renderer arranges them in responsive rows and supplies required controls. Wheel results can update the poster title, timer label or duration. The top-ranked city can change the poster title or itinerary. Incompatible connections and competing writers are rejected. The renderer owns every action and data path. The model cannot supply executable code.

Try “Give me a two-minute improv wheel of secret identities. Show the result on my timer.” Spin and adjust the dial, then ask “Keep my changes and add an animated movie poster starring the winner.” Open **How it works** to inspect the active recipe, live data and A2UI messages.

## What runs where

- [Intent matching](src/model.ts) uses local rules and sample data. It recognizes five families of prompts, variations and follow-ups. The city scores, itinerary timing and event details are illustrative.
- [The catalog](src/surfaces.tsx) registers thirteen components with the official SDK. A first A2UI 1.0 message draws the preview. A second message adds its controls. Local animation timing makes those stages visible. Reduced motion skips the stagger. Follow-ups update data and can add or remove playback and typography controls. Bindings connect each preview to its controls. A2UI action events carry the winning trip into the planner and the planner into the poster.
- [The chat](src/main.tsx) hosts each surface with `A2uiSurface`, keeps prompt versions in memory and exposes the message inspector. Follow-ups target the latest card. Manual changes are captured before the next prompt.
- [Poster rendering](src/Poster.tsx) draws procedural artwork on canvas. [Travel widgets](src/Travel.tsx) handle ranking and schedule changes. Accessible buttons and keyboard controls accompany the draggable interfaces.

[Timers and wheels](src/round.tsx) use browser time and local state. [The type sampler](src/type.tsx) previews the poster’s live title. Its interface preference is saved in the browser.

The chat layout draws on [Vercel’s generative UI preview](https://ai-sdk-preview-rsc-genui.vercel.app/). The prompt picker and version controls draw on examples from [React Bits](https://reactbits.dev/micro/prompt-bar) and [React Bits Pro](https://pro.reactbits.dev/docs/app-ui/ai-chat). These interactions are implemented locally.

## More views

[Type sampler](docs/sampler.png) · [Timer](docs/timer.png) · [Wheel](docs/wheel.png) · [Weekend picks](docs/trip.png) · [Day planner](docs/day.png) · [Playback](docs/animated.png) · [Mobile](docs/mobile.png)
